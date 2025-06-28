import React, { useEffect, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, Image } from 'react-native';
import { fetchStoryDetail } from '../gestion/covers';

export default function StoryDetail({ route }) {
  const { id } = route.params;
  const [story, setStory] = useState(null);

  useEffect(() => {
    (async () => {
      const data = await fetchStoryDetail(id);
      setStory(data);
    })();
  }, [id]);

  if (!story) return null;

  // découpe en mots et met en évidence ceux à traduire
  const words = story.content.split(/\s+/);

  return (
    <ScrollView style={{ padding: 16 }}>
      {story.coverUrl && (
        <Image source={{ uri: story.coverUrl }} style={{ width: '100%', height: 200, marginBottom: 12 }} />
      )}
      <Text style={{ fontSize: 24, fontWeight: 'bold' }}>{story.title}</Text>
      <Text style={{ marginVertical: 12 }}>
        {words.map((w, i) => {
          const m = story.words.find(x => x.original === w);
          return m ? (
            <TouchableOpacity key={i} onPress={() => alert(`${m.original} → ${m.translation}`)}>
              <Text style={{ color: 'blue' }}>{w} </Text>
            </TouchableOpacity>
          ) : (
            <Text key={i}>{w} </Text>
          );
        })}
      </Text>
    </ScrollView>
  );
}
