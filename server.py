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
from app.routes import navigation_bp, auth_bp
from app.utils import User, get_db_connection



app = Flask(__name__)
app.secret_key = 'votre_clé_secrète'  # Clé secrète pour sécuriser les sessions

app.register_blueprint(navigation_bp)
app.register_blueprint(auth_bp)

app.config['UPLOAD_FOLDER'] = os.path.join(app.root_path, 'static', 'img', 'avatars')
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
ALLOWED_EXT = {'png','jpg','jpeg','gif'}
def allowed_file(filename):
    ext = filename.rsplit('.',1)[-1].lower()
    return '.' in filename and ext in ALLOWED_EXT

# Configuration de Flask-Login
login_manager = LoginManager(app)
login_manager.login_view = 'login'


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



@login_manager.user_loader
def load_user(user_id):
    return User.get(user_id)

#--------------------------------#
# Routes de l'application
#--------------------------------#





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






@app.route('/histoires')
@login_required
def histoires():
    # 1) Récupération des histoires
    conn = get_db_connection()
    cursor = conn.cursor(buffered=True, dictionary=True)
    cursor.execute("SELECT * FROM histoires ORDER BY created_at DESC")
    stories = cursor.fetchall()

    # 2) Récupération de l'XP
    cursor.execute("SELECT xp_total FROM user_progress WHERE user_id = %s", (current_user.id,))
    row = cursor.fetchone()
    cursor.close()
    conn.close()
    total_xp = row['xp_total'] if row else 0
    level, xp_current, xp_needed, progress_percent = compute_level_progress(total_xp)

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


@app.route('/abonnement')
@login_required
def abonnement():
    # soit renvoyer un template dédié…
    return render_template('abonnement.html')
    # …soit rediriger vers offers avec une ancre
    # return redirect(url_for('offers') + '#tarif')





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

import re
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
