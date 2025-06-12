import mysql.connector
from flask_login import UserMixin, current_user

db_config = {
    "host": "localhost",
    "user": "root",
    "password": "1234",
    "database": "wordee"
}

def get_db_connection():
    return mysql.connector.connect(**db_config)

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
