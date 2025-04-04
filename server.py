from flask import Flask, render_template, request, redirect, url_for, flash
import mysql.connector
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
app.secret_key = 'votre_clé_secrète'  # Nécessaire pour utiliser flash()

# Configuration de la base de données
db_config = {
    "host": "localhost",
    "user": "root",         # Votre utilisateur MySQL
    "password": "1234",     # Votre mot de passe MySQL
    "database": "wordee"
}

def get_db_connection():
    return mysql.connector.connect(**db_config)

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

if __name__ == '__main__':
    app.run(debug=True)
