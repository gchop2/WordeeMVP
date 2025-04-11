from flask import Flask, render_template, request, redirect, url_for, flash, jsonify
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
import mysql.connector
from werkzeug.security import generate_password_hash, check_password_hash
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import secrets  # Pour générer le token
from datetime import datetime, timedelta


app = Flask(__name__)
app.secret_key = 'votre_clé_secrète'  # Clé secrète pour sécuriser les sessions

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
        p {{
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
    def __init__(self, id, nom, prenom, email, mdp):
        self.id = id
        self.nom = nom
        self.prenom = prenom
        self.email = email
        self.mdp = mdp

    @staticmethod
    def get(user_id):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = "SELECT * FROM users WHERE id = %s"
        cursor.execute(query, (user_id,))
        user = cursor.fetchone()
        cursor.close()
        conn.close()
        if user:
            return User(user['id'], user['nom'], user['prenom'], user['email'], user['mdp'])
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
    else:
        nom = request.form.get('signup_nom')
        prenom = request.form.get('signup_prenom')
        email = request.form.get('signup_email')
        password = request.form.get('signup_password')
        confirm_password = request.form.get('signup_confirm_password')
        consent = request.form.get('signup_consent')

        if password != confirm_password:
            flash("Les mots de passe ne correspondent pas")
            return redirect(url_for('signup'))

        hashed_password = generate_password_hash(password)
        conn = get_db_connection()
        cursor = conn.cursor()
        try:
            query = """
                INSERT INTO users (nom, prenom, email, mdp, consent, consent_date)
                VALUES (%s, %s, %s, %s, %s, NOW())
            """
            cursor.execute(query, (nom, prenom, email, hashed_password, 1 if consent == "on" else 0))
            conn.commit()
            flash("Création de compte réussie")
            return redirect(url_for('signup_success'))
        except mysql.connector.Error as err:
            flash("Erreur MySQL: " + str(err))
            return redirect(url_for('signup'))
        finally:
            cursor.close()
            conn.close()

@app.route('/signup_success')
def signup_success():
    return render_template("signup_success.html")

# Route de connexion
@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'GET':
        return render_template('login.html')
    else:
        email = request.form.get('login_email')
        password = request.form.get('login_password')

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    query = "SELECT * FROM users WHERE BINARY email = %s"
    cursor.execute(query, (email,))
    user_data = cursor.fetchone()
    cursor.close()
    conn.close()

    if user_data and check_password_hash(user_data['mdp'], password):
        user = User(user_data['id'], user_data['nom'], user_data['prenom'], user_data['email'], user_data['mdp'])
        login_user(user)
        return redirect(url_for('connexion_etablie'))
    else:
        flash("Email ou mot de passe incorrect")
        return redirect(url_for('login'))

# Route de déconnexion
@app.route('/logout')
@login_required
def logout():
    logout_user()
    flash("Vous avez été déconnecté.")
    return redirect(url_for('login'))

# Page protégée pour connexion établie
@app.route('/connexion_etablie')
@login_required
def connexion_etablie():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    # Récupérer la progression utilisateur
    cursor.execute("SELECT * FROM user_progress WHERE user_id = %s", (current_user.id,))
    progress = cursor.fetchone()

    # Si aucune progression n'existe, on la crée
    if not progress:
        cursor.execute("INSERT INTO user_progress (user_id) VALUES (%s)", (current_user.id,))
        conn.commit()
        cursor.execute("SELECT * FROM user_progress WHERE user_id = %s", (current_user.id,))
        progress = cursor.fetchone()

    # Charger les histoires débloquées (exemple simple : toutes les histoires)
    cursor.execute("SELECT * FROM histoires")  # Tu pourras filtrer selon les histoires débloquées
    stories = cursor.fetchall()

    cursor.close()
    conn.close()

    return render_template('/Interface/environment.html', user=current_user, progress=progress, stories=stories)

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

if __name__ == '__main__':
    app.run(debug=True)
