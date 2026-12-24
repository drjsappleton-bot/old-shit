"""Deliver Karen's present: install email, settings, first backup.

MODE=deliver does it for real, once. MODE=rehearsal sends both emails to
Steve's own Gmail and changes nothing. Prints only status, never the data.
"""
import datetime as dt
import os
import sys
from email.message import EmailMessage
from html import escape

import backup_email as backup

APP = 'https://drjsappleton-bot.github.io/old-shit/'

IPHONE = [
    'Open this email on your iPhone and tap the blue link above. It needs to open in Safari. If it opens somewhere else, '
    'press and hold the link, choose Copy, then open Safari and paste it in at the address bar.',
    'Tap the Share button (a square with an arrow pointing up). If you don\'t see it, tap the button next to the web '
    'address first, then tap Share.',
    'Scroll down and tap Add to Home Screen.',
    'If you see Open as Web App, leave it turned on. Then tap Add.',
    'Close Safari. Find the new Old Shit icon with your other apps and tap it.',
    'Sign in with the email and password below. When your iPhone offers to save the password, say yes.',
]
MAC = [
    'Open this email on your Mac, and open the blue link above in Safari.',
    'In the menu bar at the very top of the screen, click File, then Add to Dock.',
    'Click Add.',
    'Click the new Old Shit icon in the Dock, and sign in the same way.',
]


def install_email(to, login):
    msg = EmailMessage()
    msg['Subject'] = 'Merry Christmas! How to put your new app on your phone and Mac'
    msg['From'] = f"Steve <{os.environ['GMAIL_USER'].strip()}>"
    msg['To'] = to
    intro = ('Merry Christmas! Your present is an app for the booth, called Old Shit. Your items and your 2026 sales '
             'from your spreadsheet are already in it. Here is how to put it on your iPhone and your Mac. You only do this once on each.')
    signin = f'Email: {login}\nPassword: Steve will tell you. It is not in this email on purpose.'
    after = ('Your spreadsheet is still there and nothing in it was changed. You will also get an email with an Excel copy '
             'of everything in the app. That is your backup, and a new one comes every month.')
    bye = 'If anything looks wrong, call Steve. He built it, so it is his fault.\n\nLove,\nSteve'

    def steps(rows):
        return '\n'.join(f'{n}. {s}' for n, s in enumerate(rows, 1))
    msg.set_content(f'Hi Karen,\n\n{intro}\n\nThe app: {APP}\n\nON YOUR IPHONE\n{steps(IPHONE)}\n\nON YOUR MAC\n{steps(MAC)}'
                    f'\n\nTO SIGN IN\n{signin}\n\n{after}\n\n{bye}\n')

    def ol(rows):
        return '<ol style="padding-left:28px;margin:8px 0">' + ''.join(f'<li style="margin:0 0 12px">{escape(s)}</li>' for s in rows) + '</ol>'

    def h(text):
        return f'<h2 style="font-size:24px;margin:28px 0 8px;color:#1d4fa3">{text}</h2>'

    def br(text):
        return escape(text).replace('\n', '<br>')
    msg.add_alternative(
        '<!DOCTYPE html><html><body style="margin:0;padding:20px;background:#ffffff;color:#111111;'
        'font:20px/1.5 -apple-system,Helvetica,Arial,sans-serif"><div style="max-width:620px;margin:0 auto">'
        f'<p>Hi Karen,</p><p>{escape(intro)}</p>'
        f'<p style="margin:24px 0"><a href="{APP}" style="display:inline-block;background:#1d4fa3;color:#ffffff;'
        'font-size:24px;font-weight:bold;text-decoration:none;padding:16px 28px;border-radius:14px">Open Old Shit</a></p>'
        f'<p>Or use this link:<br><a href="{APP}" style="color:#1d4fa3">{APP}</a></p>'
        f'{h("On your iPhone")}{ol(IPHONE)}{h("On your Mac")}{ol(MAC)}{h("To sign in")}<p>{br(signin)}</p>'
        f'<p>{escape(after)}</p><p>{br(bye)}</p></div></body></html>', subtype='html')
    return msg


def main():
    mode = os.environ.get('MODE')
    now = dt.datetime.now(dt.timezone.utc)

    def step(name):
        return backup.api('rpc/deliver_present', 'POST', {'step': name})

    state = step('look')
    if mode == 'rehearsal':
        me = os.environ['GMAIL_USER'].strip()
        backup.send(install_email(me, state['email']))
        backup.send_backup(me, now, mark=False)
        print('Rehearsal: both emails went to Steve only. Nothing was changed.')
        return
    if mode != 'deliver':
        raise SystemExit('Unknown mode.')
    if not state['open']:
        print('Too early: the present is locked until noon Central on Christmas Day. Nothing was sent or changed.')
        sys.exit(1)

    if state['install_sent_at']:
        print('1. Install email: already sent.')
    else:
        backup.send(install_email(state['email'], state['email']))
        step('install')
        print('1. Install email: sent.')
    if state['settings_at']:
        print('2. Settings: already done.')
    else:
        step('settings')
        print('2. Settings: backups now go to her, tips are on.')
    if state['backup_sent_at']:
        print('3. First backup: already sent.')
    else:
        backup.send_backup(state['email'], now)
        step('backup')
        print('3. First backup: sent.')
    print('Delivered. Merry Christmas!')


if __name__ == '__main__':
    try:
        main()
    except Exception as e:  # keep the data out of the public log
        print(f'Delivery stopped: {type(e).__name__} {getattr(e, "code", "")}. Safe to run again; finished steps are not repeated.')
        sys.exit(1)
