USE wordee;

-- Ajout d'un parent
INSERT INTO users (email, password, role) VALUES
('parent1@example.com', 'hashed_password_1', 'parent');

-- Ajout d'un enfant
INSERT INTO children (parent_id, username, age) VALUES
(1, 'Alice', 7);

-- Ajout d'histoires
INSERT INTO stories (title, author, content, level) VALUES
('Le Petit Chaperon Rouge', 'Charles Perrault', 'Once upon a time...', 'CP'),
('Jack et le Haricot Magique', 'Traditionnel', 'There was a boy named Jack...', 'CE1');

-- Ajout de progression
INSERT INTO progress (child_id, story_id, status, last_page, score) VALUES
(1, 1, 'en cours', 3, NULL);
