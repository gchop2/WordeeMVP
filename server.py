from flask import Flask, render_template, jsonify, request
import mysql.connector

app = Flask(__name__)

# Configuration de la base de données
db_config = {
    "host": "localhost",
    "user": "root",  # Ton utilisateur MySQL
    "password": "1234",  # Ton mot de passe MySQL
    "database": "wordee"
}

# Fonction pour récupérer les données d'une table
def get_table_data(table_name):
    try:
        conn = mysql.connector.connect(**db_config)
        cursor = conn.cursor(dictionary=True)  # Format JSON

        cursor.execute(f"SELECT * FROM {table_name};")
        rows = cursor.fetchall()

        cursor.close()
        conn.close()

        return rows
    except mysql.connector.Error as err:
        return {"error": f"Erreur MySQL: {err}"}
    except Exception as e:
        return {"error": f"Erreur inattendue: {e}"}

# Route pour la page d'accueil
@app.route('/')
def home():
    return render_template('index.html')  # Flask cherche le fichier dans "templates/"

# Route pour voir les données de n'importe quelle table
@app.route('/data/<table_name>', methods=['GET'])
def get_data(table_name):
    if table_name not in ["children", "progress", "stats", "stories", "users", "utilisateurs"]:
        return jsonify({"error": "Table non reconnue"}), 400

    data = get_table_data(table_name)
    return jsonify(data)

if __name__ == '__main__':
    app.run(debug=True)
