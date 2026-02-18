import { useState, useEffect } from 'react';
import { getTimeline } from '../services/api';
import PostCard from './PostCard';

export default function Timeline() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTimeline();
  }, []);

  const loadTimeline = async () => {
    try {
      const response = await getTimeline();
      setPosts(response.data.data);
    } catch (error) {
      console.error('Errore caricamento timeline:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Caricamento...</div>;

  return (
    <div className="timeline">
      {posts.map(post => (
        <PostCard key={post._id} post={post} onUpdate={loadTimeline} />
      ))}
    </div>
  );
}