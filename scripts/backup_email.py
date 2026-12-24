"""Build the Old Shit Excel backup and email it from Gmail.

Reads every table with the Supabase secret key (a GitHub secret), writes the
same sheets as the app's Download Excel, and sends it to the address in
Settings. Prints only counts and status, never the data.
"""
import datetime as dt
import io
import json
import os
import smtplib
import sys
import urllib.request
from email.message import EmailMessage

from openpyxl import Workbook

URL = os.environ['SUPABASE_URL'].rstrip('/')
KEY = os.environ['SUPABASE_SECRET_KEY']
FORCE = os.environ.get('FORCE') == 'true'
NO_COST = 'Cost not entered'
# Changes before Karen got the app are the family's testing. The database keeps them; the app and backups don't show them.
LOG_FROM = '2026-12-25T18:00:00Z'  # same moment as LOG_FROM in docs/app.js
STATUS = {'in_stock': 'In stock', 'on_hold': 'On hold', 'sold_awaiting_payment': 'Sold, waiting on payment',
          'sold_paid': 'Sold and paid', 'returned': 'Returned', 'given_away': 'Given away',
          'kept_personally': 'Kept personally', 'broken_lost': 'Broken or lost'}


def api(path, method='GET', body=None):
    req = urllib.request.Request(f'{URL}/rest/v1/{path}', method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={'apikey': KEY,
                                          'Content-Type': 'application/json', 'Prefer': 'return=minimal'})
    with urllib.request.urlopen(req, timeout=60) as r:
        raw = r.read()
        return json.loads(raw) if raw else None


def fetch_all(table, order, where=''):
    rows, step = [], 1000
    while True:
        page = api(f'{table}?select=*{where}&order={order}&offset={len(rows)}&limit={step}')
        rows += page
        if len(page) < step:
            return rows


def num(v):
    try:
        return float(v or 0)
    except (TypeError, ValueError):
        return 0.0


def cost_known(i):
    """A blank cost is stored as 0. It is a real $0 only when she typed the 0 herself (supabase/011)."""
    return num(i.get('purchase_price')) > 0 or i.get('cost_is_zero') is True


def due(s, now):
    freq, last = s.get('backup_frequency') or 'monthly', s.get('last_backup_at')
    if freq == 'off':
        return False
    if not last:
        return True
    last = dt.datetime.fromisoformat(last.replace('Z', '+00:00'))
    if freq == 'monthly':
        return (last.year, last.month) != (now.year, now.month)
    return now - last >= dt.timedelta(days=6.5 if freq == 'weekly' else 13.5)


def sheet(wb, title, rows):
    ws = wb.create_sheet(title)
    if not rows:
        ws.append(['(none)'])
        return
    cols = list(rows[0].keys())
    ws.append(cols)
    for r in rows:
        ws.append([r[c] for c in cols])


def send(msg):
    user = os.environ['GMAIL_USER'].strip()
    pw = os.environ['GMAIL_APP_PASSWORD'].replace(' ', '').strip()
    print(f'Gmail user looks like an address: {"@" in user and " " not in user}; app password length: {len(pw)}')
    last = None
    for how in ('ssl', 'starttls'):
        stage = 'connect'
        try:
            smtp = smtplib.SMTP_SSL('smtp.gmail.com', 465, timeout=60) if how == 'ssl' else smtplib.SMTP('smtp.gmail.com', 587, timeout=60)
            with smtp:
                if how == 'starttls':
                    smtp.starttls()
                stage = 'login'
                smtp.login(user, pw)
                stage = 'send'
                smtp.send_message(msg)
            return
        except smtplib.SMTPException as e:
            print(f'Gmail {how} failed at {stage}: {type(e).__name__} {getattr(e, "smtp_code", "")}')
            last = e
    raise last


def main():
    now = dt.datetime.now(dt.timezone.utc)
    s = api('settings?select=*&id=eq.1')[0]
    to = s.get('backup_email')
    if not to:
        print('No backup email is set in Settings. Nothing sent.')
        return
    if not FORCE and not due(s, now):
        print(f"Not due yet ({s.get('backup_frequency')}). Nothing sent.")
        return
    send_backup(to, now)


def send_backup(to, now, mark=True):
    """Build the workbook and email it. mark=False leaves the last-sent date alone (rehearsals)."""
    items = fetch_all('items', 'tag_no')
    sales = fetch_all('sales', 'sale_date')
    expenses = fetch_all('expenses', 'spent_on')
    checks = fetch_all('nb_checks', 'check_date')
    log = fetch_all('change_log', 'at.desc', f'&at=gte.{LOG_FROM}')
    by_id = {i['id']: i for i in items}

    wb = Workbook()
    wb.remove(wb.active)
    sheet(wb, 'Items', [{
        'LOC': i['location'], 'INV#': i['tag_no'], 'Pur.Date': i.get('purchase_date'),
        'Description': i['title'] + (', ' + i['description'] if i.get('description') else ''),
        'K Goods': num(i.get('purchase_price')) if cost_known(i) else NO_COST, 'Repair': num(i.get('repair_cost')), 'SHIPPING': num(i.get('shipping_cost')),
        'All-in cost': num(i.get('all_in_cost')) if cost_known(i) else NO_COST, 'List': i.get('list_price'), 'Status': STATUS.get(i['status'], i['status']),
        'Needs tag': 'Yes' if i.get('needs_tag') else '', 'Out for repair': 'Yes' if i.get('out_for_repair') else '',
        'Source': i.get('source'), 'Notes': i.get('notes')} for i in items])
    sheet(wb, 'Sales', [{
        'INV#': by_id.get(x['item_id'], {}).get('tag_no'), 'Description': by_id.get(x['item_id'], {}).get('title'),
        'SOLD/DATE': x['sale_date'], 'Sold for $': num(x['sale_price']), 'Comm': num(x.get('nb_fee')) + num(x.get('extra_comm')),
        'CC CHARGE': num(x.get('card_fee')), 'Net Check': num(x.get('net')),
        'Profit after all-in cost': round(num(x.get('net')) - num(by_id[x['item_id']].get('all_in_cost')), 2)
        if cost_known(by_id.get(x['item_id'], {})) else NO_COST,
        'Paid': 'Yes' if x.get('paid') else 'No', 'Buyer': x.get('buyer')} for x in sales])
    sheet(wb, 'Expenses', [{'Date': e['spent_on'], 'Category': e['category'], 'Amount': num(e['amount']),
                            'Paid to': e.get('vendor'), 'Note': e.get('note')} for e in expenses])
    sheet(wb, 'Checks', [{'Check #': c.get('check_no'), 'Date': c['check_date'], 'Amount': num(c['amount']),
                          'Note': c.get('note')} for c in checks])
    if log:
        sheet(wb, 'Change log', [{'When': l['at'], 'Table': l['table_name'], 'Action': l['action'], 'Record': l.get('row_id'),
                                  'Before': json.dumps(l['old_values']) if l.get('old_values') else '',
                                  'After': json.dumps(l['new_values']) if l.get('new_values') else ''} for l in log])
    buf = io.BytesIO()
    wb.save(buf)

    on_hand = [i for i in items if i['status'] in ('in_stock', 'on_hold', 'sold_awaiting_payment')]
    year = str(now.year)
    sold = [x for x in sales if str(x['sale_date']).startswith(year)]
    stamp = now.astimezone(dt.timezone(dt.timedelta(hours=-6))).strftime('%Y-%m-%d')
    msg = EmailMessage()
    msg['Subject'] = f'Old Shit backup {stamp}'
    msg['From'] = f"Old Shit <{os.environ['GMAIL_USER']}>"
    msg['To'] = to
    msg.set_content(
        f'Your Old Shit backup is attached as an Excel file.\n\n'
        f'Items on hand: {len(on_hand)}\n'
        f'Sales in {year}: {len(sold)}, ${sum(num(x["sale_price"]) for x in sold):,.2f}\n'
        + (f'Changes recorded: {len(log)}\n' if log else '') +
        f'\n'
        f'Keep this email. It is a full copy of everything in the app as of today.\n')
    msg.add_attachment(buf.getvalue(), maintype='application',
                       subtype='vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                       filename=f'Old Shit {stamp}.xlsx')
    send(msg)
    if mark:
        api('settings?id=eq.1', 'PATCH', {'last_backup_at': now.isoformat()})
    print(f'Backup sent: {len(items)} items, {len(sales)} sales, {len(expenses)} expenses, {len(log)} log rows.')


if __name__ == '__main__':
    try:
        main()
    except Exception as e:  # keep the data out of the public log
        print(f'Backup failed: {type(e).__name__} {getattr(e, "code", "")}'.strip())
        sys.exit(1)
