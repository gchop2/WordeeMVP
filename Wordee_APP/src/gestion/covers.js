// src/gestion/covers.js

import { supabase } from '../../supabase';

/**
 * Génère une URL temporaire signée pour un fichier dans le bucket 'covers'.
 * @param {string} filePath – Chemin complet de l'objet dans le bucket, ex. 'public/histoires/phare_englouti.webp'
 * @param {number} expiresIn – Durée de validité en secondes (par défaut 60s)
 * @returns {Promise<string|null>} – L'URL signée, ou null en cas d’erreur
 */
export async function getCoverUrl(filePath, expiresIn = 60) {
  const { data, error } = await supabase
    .storage
    .from('covers')
    .createSignedUrl(filePath, expiresIn);

  if (error) {
    console.error('getCoverUrl error:', error);
    return null;
  }
  return data.signedUrl;
}

/**
 * Récupère la liste des histoires avec leur id, titre et URL de couverture signée.
 * @returns {Promise<Array<{ id: string, title: string, coverUrl: string|null }>>}
 */
export async function fetchStoriesList() {
  // 1) Récupérer id, title et cover_file
  const { data: stories, error: fetchErr } = await supabase
    .from('Histoires')
    .select('id, title, cover_file')
    .order('created_at', { ascending: false });

  if (fetchErr) {
    console.error('fetchStoriesList error:', fetchErr);
    return [];
  }

  // 2) Pour chaque histoire, générer l'URL signée
  const withUrls = await Promise.all(
    stories.map(async ({ id, title, cover_file }) => {
      const coverUrl = cover_file
        ? await getCoverUrl(cover_file)
        : null;
      return { id, title, coverUrl };
    })
  );

  return withUrls;
}

/**
 * Récupère le détail d'une histoire : métadonnées, contenu, URL de couverture,
 * et liste des mots à traduire (original + translation).
 * @param {string} histoireId – UUID de l'histoire
 * @returns {Promise<{
 *   id: string,
 *   title: string,
 *   content: string,
 *   coverUrl: string|null,
 *   min_age: number,
 *   verrouillage: string,
 *   words: Array<{ original: string, translation: string }>
 * }|null>}
 */
export async function fetchStoryDetail(histoireId) {
  // 1) Récupérer l'histoire
  const { data: story, error: storyErr } = await supabase
    .from('Histoires')
    .select('id, title, content, cover_file, min_age, verrouillage')
    .eq('id', histoireId)
    .single();

  if (storyErr) {
    console.error('fetchStoryDetail error:', storyErr);
    return null;
  }

  // 2) Récupérer les mots à traduire
  const { data: mots, error: motsErr } = await supabase
    .from('Mots')
    .select('original, translation')
    .eq('histoire_id', histoireId)
    .order('created_at', { ascending: true });

  if (motsErr) {
    console.error('fetchStoryDetail mots error:', motsErr);
    return null;
  }

  // 3) Générer l'URL de couverture
  const coverUrl = story.cover_file
    ? await getCoverUrl(story.cover_file)
    : null;

  return {
    id: story.id,
    title: story.title,
    content: story.content,
    coverUrl,
    min_age: story.min_age,
    verrouillage: story.verrouillage,
    words: mots.map(({ original, translation }) => ({ original, translation })),
  };
}
