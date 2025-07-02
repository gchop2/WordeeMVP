from flask import Flask, render_template, request, redirect, url_for, flash, jsonify, abort
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
import mysql.connector
from werkzeug.security import generate_password_hash, check_password_hash
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import secrets  # Pour générer le token
from datetime import datetime, timedelta
from email.mime.image import MIMEImage
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os
from flask import url_for
import random
import secrets
from werkzeug.utils import secure_filename
import re
import json



app = Flask(__name__)
app.secret_key = 'votre_clé_secrète'  # Clé secrète pour sécuriser les sessions

app.config['UPLOAD_FOLDER'] = os.path.join(app.root_path, 'static', 'img', 'avatars')
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
ALLOWED_EXT = {'png','jpg','jpeg','gif'}
def allowed_file(filename):
    ext = filename.rsplit('.',1)[-1].lower()
    return '.' in filename and ext in ALLOWED_EXT

# Configuration de Flask-Login
login_manager = LoginManager(app)
login_manager.login_view = 'login'

# Configuration de la base de données
db_config = {
    "host": "localhost",
    "user": "root",         # Votre utilisateur MySQL
    "password": "1234",     # Votre mot de passe MySQL
    "database": "wordee"
}

def compute_level_progress(total_xp):
    """
    Calcule le niveau, l'XP courante dans le niveau en cours et le pourcentage
    de la barre de progression pour un total d'XP donné.
    
    Pour le niveau N, l'XP nécessaire est N * 100.
    Exemple :
      - Si total_xp = 150 :
          niveau 1 : 100 XP requise, on retire 100 → xp_restante = 50,
          niveau = 2 et la barre affichera 50/200, soit 25%
    """
    level = 1
    xp_remaining = total_xp
    # Tant que l'XP restant est suffisant pour passer le niveau courant,
    # soustraire le seuil du niveau.
    while xp_remaining >= level * 100:
        xp_remaining -= level * 100
        level += 1
    required_xp = level * 100  # XP nécessaire pour le niveau en cours
    progress_percent = (xp_remaining / required_xp) * 100 if required_xp > 0 else 0
    return level, xp_remaining, required_xp, progress_percent


def get_db_connection():
    return mysql.connector.connect(**db_config)

# Fonction d'envoi d'email
def envoyer_email(subject, nom, prenom, email, telephone, message):
    sender_email = "wordee.test@gmail.com"
    sender_password = "sxhs rxbv unuz paba"
    receiver_email = "lelegucciardi@gmail.com"

    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"[Wordee] Nouveau message - {subject}"
    msg["From"] = sender_email
    msg["To"] = receiver_email

    html = f"""
    <html>
    <head>
      <style>
        body {{
          font-family: Arial, sans-serif;
          color: #333;
          background-color: #f9f9f9;
        }}
        .container {{
          background-color: #ffffff;
          padding: 20px;
          border-radius: 8px;
          box-shadow: 0 4px 10px rgba(0,0,0,0.1);
          max-width: 600px;
          margin: 20px auto;
        }}
        h2 {{
          color: #2a9d8f;
        }}
        
         {{
          margin-bottom: 10px;
          line-height: 1.5;
        }}
        .label {{
          font-weight: bold;
        }}
      </style>
    </head>
    <body>
      <div class="container">
        <h2>Nouveau message de contact reçu 📬</h2>
        <p><span class="label">Sujet :</span> {subject}</p>
        <p><span class="label">Nom :</span> {nom}</p>
        <p><span class="label">Prénom :</span> {prenom}</p>
        <p><span class="label">Email :</span> {email}</p>
        <p><span class="label">Téléphone :</span> {telephone or 'Non renseigné'}</p>
        <p><span class="label">Message :</span><br>{message.replace('\n', '<br>')}</p>
      </div>
    </body>
    </html>
    """
    msg.attach(MIMEText(html, "html"))
    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(sender_email, sender_password)
            server.sendmail(sender_email, receiver_email, msg.as_string())
        print("✅ Email HTML envoyé avec succès")
    except Exception as e:
        print("❌ Erreur lors de l'envoi du mail :", e)

# Modèle utilisateur pour Flask-Login
class User(UserMixin):
    def __init__(self, id, nom, prenom, email, mdp, avatar=None, abonnement='Free'):
        self.id = id
        self.nom = nom
        self.prenom = prenom
        self.email = email
        self.mdp = mdp
        self.avatar = avatar
        self.abonnement = abonnement

    @staticmethod
    def get(user_id):
        conn = get_db_connection()
        cursor = conn.cursor(buffered=True, dictionary=True)
        query = "SELECT id, nom, prenom, email, mdp, avatar, abonnement FROM users WHERE id = %s"
        cursor.execute(query, (user_id,))
        user = cursor.fetchone()
        cursor.close()
        conn.close()
        if user:
            return User(
                user['id'],
                user['nom'],
                user['prenom'],
                user['email'],
                user['mdp'],
                user['avatar'],
                user.get('abonnement', 'Free')
            )
        return None

@login_manager.user_loader
def load_user(user_id):
    return User.get(user_id)

#--------------------------------#
# Routes de l'application
#--------------------------------#

@app.route('/')
def home():
    return render_template('index.html')

# Route d'inscription
@app.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'GET':
        return render_template('signup.html')

    # ---- POST ----
    nom      = request.form['signup_nom']
    prenom   = request.form['signup_prenom']
    email    = request.form['signup_email']
    password = request.form['signup_password']
    confirm  = request.form['signup_confirm_password']
    consent  = request.form.get('signup_consent')

    # Vérification des mots de passe
    if password != confirm:
        flash("Les mots de passe ne correspondent pas")
        return redirect(url_for('signup'))

    # Hash + génération du token de vérif
    hashed     = generate_password_hash(password)
    token      = secrets.token_urlsafe(16)
    expiration = datetime.utcnow() + timedelta(hours=24)

    # Insertion en base avec is_verified = 0
    conn   = get_db_connection()
    cursor = conn.cursor()
    try:
        # 1) On crée l’utilisateur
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

        # 2) On récupère son ID pour initialiser sa progression
        new_user_id = cursor.lastrowid

        # 3) On crée sa ligne dans user_progress à 0 XP
        cursor.execute("""
       INSERT INTO user_progress (
           user_id, xp_total, created_at, updated_at
       ) VALUES (%s, %s, NOW(), NOW())
       ON DUPLICATE KEY UPDATE
           xp_total    = xp_total,      /* ne change rien */
           updated_at  = NOW()          /* ou bien simplement laisser en l’état */
   """, (new_user_id, 0))
        conn.commit()

    except mysql.connector.Error as err:
        conn.rollback()
        flash("Erreur MySQL: " + str(err))
        return redirect(url_for('signup'))

    finally:
        cursor.close()
        conn.close()

    # Préparation du lien de vérification
    verify_link = url_for('verify_email', token=token, _external=True)

    # Corps HTML de l’e‑mail, on pointe le logo sur le CID "logo_cid"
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

    # Construction du mail "related" pour inclure l'image inline
    msg = MIMEMultipart('related')
    msg['Subject'] = "[Wordee] Vérifiez votre adresse e‑mail"
    msg['From']    = "wordee.test@gmail.com"
    msg['To']      = email

    # Alternative HTML
    msg_alt = MIMEMultipart('alternative')
    msg.attach(msg_alt)
    msg_alt.attach(MIMEText(html_body, 'html'))

    # Chargement du logo et attachement inline
    logo_path = os.path.join(app.root_path, 'static', 'img', 'logo_background.png')
    with open(logo_path, 'rb') as f:
        img_data = f.read()
    logo_img = MIMEImage(img_data, name='logo.png')
    logo_img.add_header('Content-ID', '<logo_cid>')
    logo_img.add_header('Content-Disposition', 'inline', filename='logo.png')
    msg.attach(logo_img)

    # Envoi du mail (silencieux en cas d'erreur)
    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login("wordee.test@gmail.com", "sxhs rxbv unuz paba")
            server.send_message(msg)
    except Exception as e:
        print("Erreur envoi mail vérif :", e)

    # Affiche la page de confirmation
    return render_template('verification_sent.html', email=email)




# Page de succès d'inscription
@app.route('/signup_success')
def signup_success():
    return render_template("signup_success.html")

# Route de connexion
@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'GET':
        return render_template('login.html')

    # POST
    email    = request.form.get('login_email')
    password = request.form.get('login_password')

    # 1) Récupération de l'utilisateur avec is_verified
    conn   = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT id, nom, prenom, email, mdp, avatar, is_verified
        FROM users
        WHERE BINARY email = %s
    """, (email,))  # ← on récupère désormais is_verified
    user_data = cursor.fetchone()
    cursor.close()
    conn.close()

    # 2) L'utilisateur existe-t-il ?
    if not user_data:
        flash("Email ou mot de passe incorrect")
        return redirect(url_for('login'))

    # 3) Vérification de l'email
    if not user_data.get('is_verified'):
        flash("Veuillez d’abord vérifier votre adresse e-mail (consultez votre boîte).")
        return redirect(url_for('login'))

    # 4) Vérification du mot de passe
    if not check_password_hash(user_data['mdp'], password):
        flash("Email ou mot de passe incorrect")
        return redirect(url_for('login'))

    # 5) Tout est bon : connexion
    user = User(
        user_data['id'],
        user_data['nom'],
        user_data['prenom'],
        user_data['email'],
        user_data['mdp'],
        user_data.get('avatar')    # si vous avez déjà étendu User pour gérer avatar
    )
    login_user(user)
    return redirect(url_for('histoires'))




# Route de déconnexion
@app.route('/logout')
@login_required
def logout():
    logout_user()
    flash("Vous avez été déconnecté.")
    return redirect(url_for('login'))






@app.route('/forgot_password', methods=['GET', 'POST'])
def forgot_password():
    if request.method == 'GET':
        return render_template('forgot_password.html')
    else:
        email = request.form.get('email')
        ip_address = request.remote_addr

        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)

        # Vérification des tentatives de réinitialisation depuis cette IP
        cursor.execute("""
            SELECT COUNT(*) as count FROM reset_attempts 
            WHERE ip_address = %s AND attempt_time > NOW() - INTERVAL 1 HOUR
        """, (ip_address,))
        attempts = cursor.fetchone()['count']
        if attempts >= 5:
            flash("Trop de tentatives depuis cette adresse IP. Réessayez plus tard.")
            cursor.close()
            conn.close()
            return redirect(url_for('forgot_password'))

        # Enregistrement de la tentative, même si l'email est invalide
        cursor.execute("INSERT INTO reset_attempts (email, ip_address) VALUES (%s, %s)", (email, ip_address))

        # Vérifie que l'utilisateur existe
        cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
        user = cursor.fetchone()
        if not user:
            flash("Cet email n'est pas associé à un compte.")
            conn.commit()  # pour enregistrer la tentative
            cursor.close()
            conn.close()
            return redirect(url_for('forgot_password'))

        # Génération du token de réinitialisation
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

        # Envoi de l’email
        reset_link = url_for('reset_password', token=token, _external=True)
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
            return redirect(url_for('forgot_password'))

        flash("Un email a été envoyé avec les instructions pour réinitialiser votre mot de passe.")
        return redirect(url_for('login'))






@app.route('/reset_password/<token>', methods=['GET', 'POST'])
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
        return redirect(url_for('forgot_password'))

    if request.method == 'POST':
        new_password = request.form.get('new_password')
        confirm_new_password = request.form.get('confirm_new_password')

        if new_password != confirm_new_password:
            flash("Les mots de passe ne correspondent pas.")
            return redirect(url_for('reset_password', token=token))

        hashed_new_password = generate_password_hash(new_password)
        cursor.execute("UPDATE users SET mdp = %s, reset_token = NULL, reset_token_expiration = NULL, reset_ip = NULL WHERE id = %s", (hashed_new_password, user['id']))
        conn.commit()
        cursor.close()
        conn.close()

        flash("Votre mot de passe a été réinitialisé avec succès. Veuillez vous connecter.")
        return redirect(url_for('login'))

    cursor.close()
    conn.close()
    return render_template('reset_password.html', token=token)






# Les autres routes restent inchangées...
@app.route('/explorer')
def explorer():
    return render_template('explorer.html')




@app.route('/offers')
def offers():
    return render_template('offers.html')





@app.route('/a-propos')
def about():
    return render_template('a-propos.html')




@app.route('/contact')
def contact_redirect():
    return redirect(url_for('about') + '#contact')




@app.route('/newsletter', methods=['POST'])
def newsletter():
    email = request.form.get('newsletter_email')
    if not email:
        return jsonify({"success": False, "message": "Veuillez entrer un email valide."}), 400
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("INSERT INTO Abonnes_Newsletter (email) VALUES (%s)", (email,))
        conn.commit()
        return jsonify({"success": True, "message": "Inscription réussie ✅"})
    except mysql.connector.IntegrityError:
        return jsonify({"success": False, "message": "Cet email est déjà inscrit."}), 409
    except mysql.connector.Error as err:
        return jsonify({"success": False, "message": f"Erreur MySQL : {str(err)}"}), 500
    finally:
        cursor.close()
        conn.close()




@app.route('/compare')
def compare_redirect():
    return redirect(url_for('offers') + '#nos-offres')




@app.route('/tarif')
def tarif_redirect():
    return redirect(url_for('offers') + '#tarif')




@app.route('/mentions')
def mentions():
    return render_template('mentions.html')




@app.route('/cgu')
def cgu():
    return render_template('cgu.html')




@app.route('/contact', methods=['POST'])
def envoyer_contact():
    subject = request.form.get('subject')
    nom = request.form.get('nom')
    prenom = request.form.get('prenom')
    email = request.form.get('email')
    telephone = request.form.get('telephone')
    message = request.form.get('message')
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        query = """
            INSERT INTO demande (subject, nom, prenom, email, telephone, message)
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        cursor.execute(query, (subject, nom, prenom, email, telephone, message))
        conn.commit()
        envoyer_email(subject, nom, prenom, email, telephone, message)
        flash("Votre demande a bien été envoyée. Merci !")
    except mysql.connector.Error as err:
        flash("Erreur lors de l'envoi : " + str(err))
    finally:
        cursor.close()
        conn.close()
    return redirect(url_for('about') + '#contact')

# Route pour séucrisation de la déconnexion
@app.after_request
def add_header(response):
    """
    Ajoute des en-têtes de contrôle de cache pour empêcher la mise en cache
    des pages protégées. Ainsi, après une déconnexion, l'utilisateur ne peut
    pas revenir en arrière et voir une version cache de la session protégée.
    """
    response.headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, post-check=0, pre-check=0, max-age=0'
    response.headers['Pragma'] = 'no-cache'
    response.headers['Expires'] = '0'
    return response



# Route de vérification de l'email
@app.route('/verify/<token>')
def verify_email(token):
    # Connexion à la base et récupération de l'utilisateur via le token
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT id, verification_token_expiration
        FROM users
        WHERE verification_token = %s
    """, (token,))
    user = cursor.fetchone()

    # Cas d'un token invalide ou expiré
    if not user or datetime.utcnow() > user['verification_token_expiration']:
        cursor.close()
        conn.close()
        return render_template('verification_failed.html')

    # Token valide : on active le compte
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

    # Affiche la page de succès
    return render_template('verification_success.html')




@app.route('/histoires')
@login_required
def histoires():
    # Ouvre une connexion à la base de données
    # 1) Récupération des histoires
    conn = get_db_connection()
    cursor = conn.cursor(buffered=True, dictionary=True)

        # 0) Toutes les histoires pour le slider
    cursor.execute("SELECT * FROM histoires ORDER BY created_at DESC")
    stories = cursor.fetchall()

    # 1) Nouveautés (5 plus récentes)
    cursor.execute("""
        SELECT * FROM histoires
        ORDER BY created_at DESC
        LIMIT 9
    """)
    nouveautes = cursor.fetchall()

    # 2) Recommandé (5 aléatoires)
    cursor.execute("""
        SELECT * FROM histoires
        ORDER BY RAND()
        LIMIT 5
    """)
    recommande = cursor.fetchall()

    # 3) Sections par difficulté
    difficulties = ['Découverte','Débutant','Intermédiaire','Difficile','Expert','Bilingue']
    diff_sections = {}
    for lvl in difficulties:
        cursor.execute("""
            SELECT * FROM histoires
            WHERE Difficulté = %s
            ORDER BY titre
        """, (lvl,))
        diff_sections[lvl] = cursor.fetchall()

    # 4) Narration Audio
    cursor.execute("""
        SELECT * FROM histoires
        WHERE Audio = 'oui'
        ORDER BY titre
    """)
    audio_stories = cursor.fetchall()

    # 5) Récupère l'XP total de l'utilisateur courant
    cursor.execute(
        "SELECT xp_total FROM user_progress WHERE user_id = %s",
        (current_user.id,)
    )
    # 2) Récupération de l'XP
    cursor.execute("SELECT xp_total FROM user_progress WHERE user_id = %s", (current_user.id,))
    row = cursor.fetchone()

    # Ferme curseur et connexion
    cursor.close()
    conn.close()

    # Détermine l'XP total (0 si aucune entrée)
    total_xp = row['xp_total'] if row else 0

    # Calcule le niveau, l'XP du niveau en cours, l'XP nécessaire et le pourcentage
    level, xp_current, xp_needed, progress_percent = compute_level_progress(total_xp)

    # Rend le template en passant toutes les listes et variables
    # 3) Construction des blocs pour le template
    hero_stories = stories[:5]  # si moins de 5, ça retournera tout simplement ce qu'il y a
    nouveautes   = stories[:8] if len(stories) > 1 else []
    rec_candidates = stories[1:] if len(stories) > 1 else []
    recommande   = random.sample(rec_candidates, 6) if len(rec_candidates) > 6 else rec_candidates

    diff_sections = {}
    for s in stories:
        niveau = s.get('Difficulté') or 'Autre'
        diff_sections.setdefault(niveau, []).append(s)

    audio_stories = [s for s in stories if s.get('Audio') == 'oui']

    # 4) Passage au template
    return render_template(
        'Interface/environment.html',
        stories=stories,
        hero_stories=hero_stories,
        nouveautes=nouveautes,
        recommande=recommande,
        diff_sections=diff_sections,
        audio_stories=audio_stories,
        total_xp=total_xp,
        level=level,
        xp_current=xp_current,
        xp_needed=xp_needed,
        progress_percent=round(progress_percent, 2)
    )


@app.route('/histoires/<int:id>')
@login_required
def lire_histoire(id):
    conn   = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    # 1) Vérifier que l'histoire existe + récupérer son verrouillage
    cursor.execute("SELECT verrouillage FROM histoires WHERE id = %s", (id,))
    lock_info = cursor.fetchone()
    if not lock_info:
        cursor.close()
        conn.close()
        abort(404)

    # 2) Si Premium et user pas Premium => rediriger vers abonnement
    if lock_info['verrouillage'] == 'Premium' and current_user.abonnement != 'Premium':
        cursor.close()
        conn.close()
        return redirect(url_for('abonnement'))

    # 3) Récupérer tous les détails de l’histoire
    cursor.execute("""
        SELECT
            id, titre, description, cover_image,
            content AS Content,
            Illustrations, Difficulté, Audio, Animation, verrouillage
        FROM histoires
        WHERE id = %s
    """, (id,))
    story_details = cursor.fetchone()
    if not story_details:
        cursor.close()
        conn.close()
        abort(404)

    # 4) Récupérer les traductions
    cursor.execute("""
        SELECT english_term, french_translation
        FROM story_translations
        WHERE story_id = %s
    """, (id,))
    translations = {
        row['english_term'].lower(): row['french_translation']
        for row in cursor.fetchall()
    }

    # 5) Parser la colonne Illustrations (JSON) en liste Python
    if story_details.get('Illustrations'):
        try:
            story_details['Illustrations'] = json.loads(story_details['Illustrations'])
        except (ValueError, TypeError):
            story_details['Illustrations'] = []
    else:
        story_details['Illustrations'] = []

    cursor.close()
    conn.close()

    # 6) Renvoyer le template avec un objet “story” plus clair
    story = {
        **story_details,
        'translations': translations
    }
    return render_template('Interface/lecture.html', story=story)



@app.route('/upload_avatar', methods=['POST'])
@login_required
def upload_avatar():
    file = request.files.get('avatar')
    if not file or not allowed_file(file.filename):
        return jsonify({'success': False, 'message': 'Fichier non valide.'}), 400

    # Génère un nom unique
    filename = secure_filename(f"{current_user.id}_{secrets.token_hex(8)}_{file.filename}")
    dest = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(dest)

    # Met à jour la BDD
    conn   = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "UPDATE users SET avatar = %s WHERE id = %s",
        (filename, current_user.id)
    )
    conn.commit()
    cursor.close()
    conn.close()

    # Retourne l’URL de la nouvelle image
    return jsonify({
        'success': True,
        'url': url_for('static', filename=f'img/avatars/{filename}')
    })




from markupsafe import Markup

@app.template_filter('highlight_terms')
def highlight_terms(content, translations):
    # trie les termes (mots + expressions) par longueur décroissante
    terms = sorted(translations.keys(), key=len, reverse=True)
    # regex qui matche bordure de mot pour mots ET expressions
    pattern = r'(?<!\w)(' + '|'.join(map(re.escape, terms)) + r')(?!\w)'
    def repl(m):
        orig = m.group(0)
        # on regarde en insensitive : fallback sur la forme exacte
        tr = translations.get(orig.lower(), translations.get(orig, ''))
        return (
            f'<span class="wordee-term" '
            f'data-translation="{tr}" title="{tr}">{orig}</span>'
        )
    # re.sub avec IGNORECASE et on marque le résultat safe HTML
    return Markup(re.sub(pattern, repl, content, flags=re.IGNORECASE))
















if __name__ == '__main__':
    app.run(debug=True)