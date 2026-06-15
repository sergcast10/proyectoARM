db.getSiblingDB('dashboardDB').usuarios.updateOne(
    { nickname: 'admin' },
    { $set: { password: '$argon2id$v=19$m=65536,t=3,p=4$GhJVNyo3bXYpGwaEJuYRag$PhmAmHjwe9p7bD1MRHxPQChdn4NGVKO5ONb+gZF5Rvo' } }
);
