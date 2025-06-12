from flask import Blueprint, render_template, redirect, url_for

navigation_bp = Blueprint('navigation', __name__)

@navigation_bp.route('/')
def home():
    return render_template('index.html')

@navigation_bp.route('/explorer')
def explorer():
    return render_template('explorer.html')

@navigation_bp.route('/offers')
def offers():
    return render_template('offers.html')

@navigation_bp.route('/a-propos')
def about():
    return render_template('a-propos.html')

@navigation_bp.route('/contact')
def contact_redirect():
    return redirect(url_for('navigation.about') + '#contact')

@navigation_bp.route('/compare')
def compare_redirect():
    return redirect(url_for('navigation.offers') + '#nos-offres')

@navigation_bp.route('/tarif')
def tarif_redirect():
    return redirect(url_for('navigation.offers') + '#tarif')

@navigation_bp.route('/mentions')
def mentions():
    return render_template('mentions.html')

@navigation_bp.route('/cgu')
def cgu():
    return render_template('cgu.html')
