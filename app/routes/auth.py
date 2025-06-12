from flask import Blueprint, render_template, request, redirect, url_for, flash, jsonify, abort, current_app
from flask_login import login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash, check_password_hash
import mysql.connector
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import secrets
from datetime import datetime, timedelta
import os

from app.utils import User, get_db_connection


auth_bp = Blueprint('auth', __name__)

### -------- INSCRIPTION -------- ###
@auth_bp.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'GET':
        return render_template('signup.html')

    nom      = request.form['signup_nom']
    prenom   = request.form['signup_prenom']
    email    = request.form['signup_email']
    password = request.form['signup_password']
    confirm  = request.form['signup_confirm_password']
    consent  = request.form.get('signup_consent')

    if password != confirm:
        flash("Les mots de passe ne correspondent pas")
        return redirect(url_for('auth.signup'))

    hashed     = generate_password_hash(password)
    token      = secrets.token_urlsafe(16)
    expiration = datetime.utcnow() + timedelta(hours=24)

    conn   = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO users (
                nom, prenom, email, mdp,
                consent, consent_date,
                is_verified, verification_token, verification_token_expiration,
                created_at, updated_at
            )
            VALUES (%s, %s, %s, %s, %s, NOW(), 0, %s, %s, NOW(), NOW())
        """, (
            nom, prenom, email, hashed,
            1 if consent == 'on' else 0,
            token, expiration
        ))
        conn.commit()
        new_user_id = cursor.lastrowid

        cursor.execute("""
           INSERT INTO user_progress (
               user_id, xp_total, created_at, updated_at
           ) VALUES (%s, %s, NOW(), NOW())
           ON DUPLICATE KEY UPDATE
               xp_total    = xp_total,
               updated_at  = NOW()
       """, (new_user_id, 0))
        conn.commit()

    except mysql.connector.Error as err:
        conn.rollback()
        flash("Erreur MySQL: " + str(err))
        return redirect(url_for('auth.signup'))

    finally:
        cursor.close()
        conn.close()

    verify_link = url_for('auth.verify_email', token=token, _external=True)

    html_body = f"""\
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><title>Activez votre compte Wordee</title></head>
<body style="margin:0;padding:0;background:#f0f4f8;font-family:Arial,sans-serif;">
  <div style="max-width:600px;margin:30px auto;background:#fff;border-radius:8px;
              box-shadow:0 4px 12px rgba(0,0,0,0.1);overflow:hidden;">
    <div style="background:#2a9d8f;padding:20px;text-align:center;">
      <img src="cid:logo_cid" alt="Logo Wordee" style="height:40px;">
    </div>
    <div style="padding:30px;color:#333;">
      <h1 style="color:#2a9d8f;font-size:24px;margin-bottom:20px;">Activez votre compte Wordee</h1>
      <p>Bonjour {prenom},</p>
      <p>Merci de vous être inscrit·e sur Wordee. Pour activer votre compte et commencer à apprendre en t’amusant, cliquez sur le bouton ci‑dessous :</p>
      <p style="text-align:center;margin:30px 0;">
        <a href="{verify_link}" style="
           display:inline-block;
           background:#2a9d8f;color:#fff;
           text-decoration:none;padding:12px 24px;
           border-radius:4px;font-weight:bold;
        ">Vérifier mon e‑mail</a>
      </p>
      <p style="font-size:12px;color:#777;margin-top:20px;">
        Ce lien expirera dans 24 heures. Si vous ne l’avez pas demandé, ignorez simplement cet e‑mail.
      </p>
    </div>
    <div style="background:#f9f9f9;padding:15px;text-align:center;
                font-size:12px;color:#999;">
      &copy; 2025 Wordee • Fait pour apprendre avec le sourire 🧠🌈
    </div>
  </div>
</body>
</html>
"""

    msg = MIMEMultipart('related')
    msg['Subject'] = "[Wordee] Vérifiez votre adresse e‑mail"
    msg['From']    = "wordee.test@gmail.com"
    msg['To']      = email

    msg_alt = MIMEMultipart('alternative')
    msg.attach(msg_alt)
    msg_alt.attach(MIMEText(html_body, 'html'))

    # Chargement du logo et attachement inline (optionnel, adapte le chemin si besoin)
    try:
        logo_path = os.path.join(current_app.root_path, 'static', 'img', 'logo_background.png')
        with open(logo_path, 'rb') as f:
            img_data = f.read()
        logo_img = MIMEImage(img_data, name='logo.png')
        logo_img.add_header('Content-ID', '<logo_cid>')
        logo_img.add_header('Content-Disposition', 'inline', filename='logo.png')
        msg.attach(logo_img)
    except Exception as e:
        print("Erreur chargement logo:", e)

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login("wordee.test@gmail.com", "sxhs rxbv unuz paba")
            server.send_message(msg)
    except Exception as e:
        print("Erreur envoi mail vérif :", e)

    return render_template('verification_sent.html', email=email)


@auth_bp.route('/signup_success')
def signup_success():
    return render_template("signup_success.html")

### -------- CONNEXION -------- ###
@auth_bp.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'GET':
        return render_template('login.html')

    email    = request.form.get('login_email')
    password = request.form.get('login_password')

    conn   = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT id, nom, prenom, email, mdp, avatar, abonnement, is_verified
        FROM users
        WHERE BINARY email = %s
    """, (email,))
    user_data = cursor.fetchone()
    cursor.close()
    conn.close()

    if not user_data:
        flash("Email ou mot de passe incorrect")
        return redirect(url_for('auth.login'))

    if not user_data.get('is_verified'):
        flash("Veuillez d’abord vérifier votre adresse e-mail (consultez votre boîte).")
        return redirect(url_for('auth.login'))

    if not check_password_hash(user_data['mdp'], password):
        flash("Email ou mot de passe incorrect")
        return redirect(url_for('auth.login'))

    user = User(
        user_data['id'],
        user_data['nom'],
        user_data['prenom'],
        user_data['email'],
        user_data['mdp'],
        user_data.get('avatar'),
        user_data.get('abonnement', 'Free')
    )
    login_user(user)
    return redirect(url_for('histoires'))

### -------- DECONNEXION -------- ###
@auth_bp.route('/logout')
@login_required
def logout():
    logout_user()
    flash("Vous avez été déconnecté.")
    return redirect(url_for('auth.login'))

### -------- MOT DE PASSE OUBLIÉ / RESET -------- ###
@auth_bp.route('/forgot_password', methods=['GET', 'POST'])
def forgot_password():
    if request.method == 'GET':
        return render_template('forgot_password.html')
    else:
        email = request.form.get('email')
        ip_address = request.remote_addr

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        cursor.execute("""
            SELECT COUNT(*) as count FROM reset_attempts 
            WHERE ip_address = %s AND attempt_time > NOW() - INTERVAL 1 HOUR
        """, (ip_address,))
        attempts = cursor.fetchone()['count']
        if attempts >= 5:
            flash("Trop de tentatives depuis cette adresse IP. Réessayez plus tard.")
            cursor.close()
            conn.close()
            return redirect(url_for('auth.forgot_password'))

        cursor.execute("INSERT INTO reset_attempts (email, ip_address) VALUES (%s, %s)", (email, ip_address))

        cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
        user = cursor.fetchone()
        if not user:
            flash("Cet email n'est pas associé à un compte.")
            conn.commit()
            cursor.close()
            conn.close()
            return redirect(url_for('auth.forgot_password'))

        token = secrets.token_urlsafe(16)
        expiration = datetime.utcnow() + timedelta(minutes=30)

        cursor.execute("""
            UPDATE users 
            SET reset_token = %s, reset_token_expiration = %s, reset_ip = %s 
            WHERE id = %s
        """, (token, expiration, ip_address, user['id']))
        conn.commit()
        cursor.close()
        conn.close()

        reset_link = url_for('auth.reset_password', token=token, _external=True)
        email_body = f"""Bonjour,

Pour réinitialiser votre mot de passe, cliquez sur le lien suivant :
{reset_link}

Ce lien expirera dans 30 minutes.

Si vous n'avez pas demandé cette réinitialisation, ignorez cet email."""

        try:
            msg = MIMEText(email_body)
            msg['Subject'] = "Réinitialisation de votre mot de passe Wordee"
            msg['From'] = "wordee.test@gmail.com"
            msg['To'] = email
            with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
                server.login("wordee.test@gmail.com", "sxhs rxbv unuz paba")
                server.send_message(msg)
        except Exception as e:
            print("Erreur lors de l'envoi de l'email :", e)
            flash("Une erreur est survenue lors de l'envoi de l'email.")
            return redirect(url_for('auth.forgot_password'))

        flash("Un email a été envoyé avec les instructions pour réinitialiser votre mot de passe.")
        return redirect(url_for('auth.login'))

@auth_bp.route('/reset_password/<token>', methods=['GET', 'POST'])
def reset_password(token):
    ip_address = request.remote_addr
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM users WHERE reset_token = %s", (token,))
    user = cursor.fetchone()

    if (not user or not user.get("reset_token_expiration") or datetime.utcnow() > user["reset_token_expiration"]
        or user.get("reset_ip") != ip_address):
        cursor.close()
        conn.close()
        flash("Le lien de réinitialisation est invalide, a expiré ou l'adresse IP a changé.")
        return redirect(url_for('auth.forgot_password'))

    if request.method == 'POST':
        new_password = request.form.get('new_password')
        confirm_new_password = request.form.get('confirm_new_password')

        if new_password != confirm_new_password:
            flash("Les mots de passe ne correspondent pas.")
            return redirect(url_for('auth.reset_password', token=token))

        hashed_new_password = generate_password_hash(new_password)
        cursor.execute("UPDATE users SET mdp = %s, reset_token = NULL, reset_token_expiration = NULL, reset_ip = NULL WHERE id = %s", (hashed_new_password, user['id']))
        conn.commit()
        cursor.close()
        conn.close()

        flash("Votre mot de passe a été réinitialisé avec succès. Veuillez vous connecter.")
        return redirect(url_for('auth.login'))

    cursor.close()
    conn.close()
    return render_template('reset_password.html', token=token)

### -------- VÉRIFICATION EMAIL -------- ###
@auth_bp.route('/verify/<token>')
def verify_email(token):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT id, verification_token_expiration
        FROM users
        WHERE verification_token = %s
    """, (token,))
    user = cursor.fetchone()

    if not user or datetime.utcnow() > user['verification_token_expiration']:
        cursor.close()
        conn.close()
        return render_template('verification_failed.html')

    cursor.execute("""
        UPDATE users
        SET is_verified = 1,
            verification_token = NULL,
            verification_token_expiration = NULL
        WHERE id = %s
    """, (user['id'],))
    conn.commit()
    cursor.close()
    conn.close()

    return render_template('verification_success.html')
