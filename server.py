from flask import Flask, render_template, request, redirect, url_for, flash
import mysql.connector
from werkzeug.security import generate_password_hash, check_password_hash

import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

from flask import jsonify

app = Flask(__name__)
app.secret_key = 'votre_clé_secrète'  # Nécessaire pour utiliser flash()

# Configuration de la base de données
db_config = {
    "host": "localhost",
    "user": "root",         # Votre utilisateur MySQL
    "password": "1234",     # Votre mot de passe MySQL
    "database": "wordee"
}

# Configuration de l'email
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


def get_db_connection():
    return mysql.connector.connect(**db_config)


#---------------------------------------------# Routes de l'application ---------------------------------------------#
#--------------------------------------------------------------------------------------------------------------------#

# Route pour la page d'accueil
@app.route('/')
def home():
    return render_template('index.html')

# Route pour traiter l'inscription
@app.route('/signup', methods=['POST'])
def signup():
    # Récupération des données du formulaire d'inscription
    nom = request.form.get('signup_nom')
    prenom = request.form.get('signup_prenom')
    age = request.form.get('signup_age')
    username = request.form.get('signup_username')
    email = request.form.get('signup_email')
    password = request.form.get('signup_password')
    confirm_password = request.form.get('signup_confirm_password')

    if password != confirm_password:
        flash("Les mots de passe ne correspondent pas")
        return redirect(url_for('home'))

    # Hachage du mot de passe
    hashed_password = generate_password_hash(password)

    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        query = "INSERT INTO users (nom, prenom, age, email, username, mdp) VALUES (%s, %s, %s, %s, %s, %s)"
        cursor.execute(query, (nom, prenom, age, email, username, hashed_password))
        conn.commit()
        flash("Création de compte avec succès")
        return redirect(url_for('signup_success'))
    except mysql.connector.Error as err:
        flash("Erreur MySQL: " + str(err))
        return redirect(url_for('home'))
    finally:
        cursor.close()
        conn.close()

# Route pour afficher la page d'inscription réussie
@app.route('/signup_success')
def signup_success():
    return render_template('signup_success.html')

# Route pour traiter la connexion
@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'GET':
        return render_template('login.html')
    else:
        username = request.form.get('login_username')
        password = request.form.get('login_password')

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    # Utilisation de BINARY pour rendre la comparaison sensible à la casse
    query = "SELECT * FROM users WHERE BINARY username = %s"
    cursor.execute(query, (username,))
    user = cursor.fetchone()
    cursor.close()
    conn.close()

    if user and check_password_hash(user['mdp'], password):
        return render_template('connexion_etablie.html', user=user)
    else:
        flash("Nom d'utilisateur ou mot de passe incorrect")
        return redirect(url_for('home'))

#Acceder a la page Explorer Wordee
@app.route('/explorer')
def explorer():
    return render_template('explorer.html')

#Acceder a la page Nos Offres 
@app.route('/offers')
def offers():
    return render_template('offers.html')

#Acceder a la page  a propos
@app.route('/a-propos')
def about():
    return render_template('a-propos.html')

# Redirige vers la section contact de la page à-propos
@app.route('/contact')
def contact_redirect():
    return redirect(url_for('about') + '#contact')

# Enregistrer une demande d'inscription à la newsletter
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


# Redirige vers la section Comparaison de la page à Nos offres
@app.route('/compare')
def compare_redirect():
    return redirect(url_for('offers') + '#nos-offres')

# Redirige vers la section Tarifde la page à Nos offres
@app.route('/tarif')
def tarif_redirect():
    return redirect(url_for('offers') + '#tarif')


# acceder a la page Mentions légales
@app.route('/mentions')
def mentions():
    return render_template('mentions.html')

# accéder a la page CGU
@app.route('/cgu')
def cgu():
    return render_template('cgu.html')

# Enregistrer une demande via le formulaire de contact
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
