CREATE TABLE IF NOT EXISTS profiles (
 id TEXT PRIMARY KEY,
 credential TEXT UNIQUE NOT NULL,
 card TEXT NOT NULL,
 active INTEGER NOT NULL,
 updated INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS choices (
 src TEXT NOT NULL, dst TEXT NOT NULL,
 vote INTEGER NOT NULL, PRIMARY KEY(src,dst)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS messages (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 room TEXT NOT NULL, sender TEXT NOT NULL, body TEXT NOT NULL, sent INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS room_history ON messages(room,id);
