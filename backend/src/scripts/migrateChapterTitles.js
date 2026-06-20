require('dotenv').config();

const { sequelize, Chapter } = require('../models');
const { buildChapterTitle } = require('../utils/chapterTitle');

async function migrateChapterTitles() {
  await sequelize.authenticate();

  const chapters = await Chapter.findAll({
    attributes: ['id', 'chapter_number', 'title'],
    order: [['id', 'ASC']],
  });

  let updatedCount = 0;

  for (const chapter of chapters) {
    const nextTitle = buildChapterTitle(chapter.chapter_number, chapter.title);
    if (chapter.title === nextTitle) continue;

    await chapter.update({ title: nextTitle });
    updatedCount += 1;
    console.log(`Updated chapter #${chapter.id}: ${nextTitle}`);
  }

  console.log(`Done. Updated ${updatedCount}/${chapters.length} chapter titles.`);
}

migrateChapterTitles()
  .then(async () => {
    await sequelize.close();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error('Chapter title migration failed:', error);
    try {
      await sequelize.close();
    } catch {}
    process.exit(1);
  });
