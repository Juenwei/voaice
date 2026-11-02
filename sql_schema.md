\-- =============================================================================
\-- Database Schema extracted from ERD: Game tables (VoAIcE)
\-- Target DBMS: PostgreSQL
\-- =============================================================================

\-- Drop tables if they already exist (in reverse dependency order)
DROP TABLE IF EXISTS contentword_phoneme CASCADE;
DROP TABLE IF EXISTS phonemes CASCADE;
DROP TABLE IF EXISTS contents_word CASCADE;
DROP TABLE IF EXISTS game_contents CASCADE;
DROP TABLE IF EXISTS game_completions CASCADE;
DROP TABLE IF EXISTS game_progresses CASCADE;
DROP TABLE IF EXISTS game CASCADE;
DROP TABLE IF EXISTS ref_game CASCADE;
DROP TABLE IF EXISTS ref_category CASCADE;

\-- =============================================================================
\-- 1. Reference / Master Tables
\-- =============================================================================

\-- Table: ref_category
\-- Category of the games, it decide how does the web page look like
CREATE TABLE ref_category (
id SERIAL PRIMARY KEY,
name VARCHAR(50) NOT NULL,
description VARCHAR(200),
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

\-- Table: ref_game
\-- Actual data of the game/course/exam ,it have the question scripts but in JSON format, it need process into the metadata and extract 
\-- to table game, game_progresses, game_contents, contents_data when user start the level. 
CREATE TABLE ref_game (
id SERIAL PRIMARY KEY,
name VARCHAR(50) NOT NULL,
description VARCHAR(200),
questions JSONB NOT NULL,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

\-- Table: phonemes
\-- Non-metadata: Total of 68 valid rows of data (24 consonants x 3 positions, minus 4 impossible), data will manually enter by developer, this table shall be read only.
CREATE TABLE phonemes (
id SERIAL PRIMARY KEY,
phoneme_value VARCHAR(10) NOT NULL,
phoneme_position SMALLINT NOT NULL,
is_vowel BOOLEAN NOT NULL,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

\-- =============================================================================
\-- 2. Core Game Session & Progress Tables
\-- =============================================================================

\-- Table: game
\-- Stores game session metadata when child user starts the game, create every row for every new game even from same row in ref_game
CREATE TABLE game (
id SERIAL PRIMARY KEY,
child_id INT NOT NULL,
ref_game_id INT REFERENCES ref_game(id) ON DELETE RESTRICT,
ref_category_id INT REFERENCES ref_category(id) ON DELETE RESTRICT,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, 
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP );

\-- Table: game_progresses
\-- Single game save (only 1) for every row of 'game'
CREATE TABLE game_progresses (
id SERIAL PRIMARY KEY,
game_id INT NOT NULL UNIQUE REFERENCES game(id) ON DELETE CASCADE,
status VARCHAR(50) NOT NULL,
game_at TIMESTAMP,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

\-- Table: game_completions
\-- Single Completion record (only 1 per game) added when user completes a "game" (includes SODA metrics)
CREATE TABLE game_completions (
id SERIAL PRIMARY KEY,
game_progresses_id INT NOT NULL UNIQUE REFERENCES game_progresses(id) ON DELETE CASCADE,
avg_substitution NUMERIC DEFAULT 0,
avg_omission NUMERIC DEFAULT 0,
avg_distortion NUMERIC DEFAULT 0,
avg_addition NUMERIC DEFAULT 0,
avg_score NUMERIC DEFAULT 0,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

\-- =============================================================================
\-- 3. Game Content & Word Assessment Tables
\-- =============================================================================

\-- Table: game_contents
\-- Represents data for 1 level / question within the game
CREATE TABLE game_contents (
id SERIAL PRIMARY KEY,
game_progress_id INT NOT NULL REFERENCES game_progresses(id) ON DELETE CASCADE,
status VARCHAR(50) NOT NULL,
sentence VARCHAR(200),
img_url varchar (200) NOT NULL,
video_url varchar (200),
tried_attempts SMALLINT DEFAULT 0,
sentence_pcc_score NUMERIC, 
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

\-- Table: contents_word
\-- Represents data for 1 word (flashcards have 1 row; sentences have multiple rows)
CREATE TABLE contents_word (
id SERIAL PRIMARY KEY,
game_content_id INT NOT NULL REFERENCES game_contents(id) ON DELETE CASCADE,
word VARCHAR(30) NOT NULL,
syllabus VARCHAR(100),
substitution JSONB,
addition JSONB,
distortion JSONB,
omission JSONB,
pcc_score INT DEFAULT 0,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

\-- Table: contentword_phoneme
\-- Junction table mapping content words to specific phonemes with syllable positioning
CREATE TABLE contentword_phoneme (
contents_word_id INT NOT NULL REFERENCES contents_word(id) ON DELETE CASCADE,
phoneme_seq_order SMALLINT NOT NULL CHECK (phoneme_seq_order > 0),
phoneme_id INT NOT NULL REFERENCES phonemes(id) ON DELETE RESTRICT,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
PRIMARY KEY (contents_word_id, phoneme_seq_order)
);

\-- =============================================================================
\-- 4. Foreign Key Performance Indexes
\-- =============================================================================

CREATE INDEX idx_game_ref_game_id ON game(ref_game_id);
CREATE INDEX idx_game_ref_category_id ON game(ref_category_id);
CREATE INDEX idx_game_child_id ON game(child_id);

CREATE INDEX idx_game_progress_game_id ON game_progresses(game_id);
CREATE INDEX idx_game_completions_progress_id ON game_completions(game_progress_id);

CREATE INDEX idx_game_contents_progress_id ON game_contents(game_progresses_id);
CREATE INDEX idx_contents_word_content_id ON contents_word(game_content_id);

CREATE INDEX idx_contentword_phoneme_phoneme_id ON contentword_phoneme(phoneme_id);