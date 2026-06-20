const {
  User,
  Manga,
  Category,
  Chapter,
  ChapterContent,
  Comment,
  CommentSticker,
  CommentReport,
  HeroSlide,
  ViewLog,
  sequelize,
} = require('../models');
const { Op } = require('sequelize');
const { ADMIN_ROLE_ID, UPLOADER_ROLE_ID } = require('../middlewares/auth');
const mangaInclude = [
  {
    model: Category,
    through: { attributes: [] },
  },
  {
    model: Chapter,
    attributes: ['id', 'chapter_number', 'slug', 'title', 'view_count', 'created_at'],
  },
];

const userSafeAttributes = ['id', 'username', 'email', 'avatar', 'role_id', 'created_at'];

const isAdminUser = req => Number(req.user?.role_id) === ADMIN_ROLE_ID;
const isUploaderUser = req => Number(req.user?.role_id) === UPLOADER_ROLE_ID;
const getUploaderScope = req => (isAdminUser(req) ? {} : { uploader_id: Number(req.user?.id) || 0 });

const mergeWhereClauses = (...clauses) => {
  const activeClauses = clauses.filter(clause => clause && Object.keys(clause).length > 0);
  if (activeClauses.length === 0) return {};
  if (activeClauses.length === 1) return activeClauses[0];
  return { [Op.and]: activeClauses };
};

const requireAdminOnly = (req, res) => {
  if (isAdminUser(req)) return false;
  res.status(403).json({ message: 'Chỉ admin mới có quyền thực hiện thao tác này' });
  return true;
};

const findManageableManga = async (req, mangaId, options = {}) => Manga.findOne({
  ...options,
  where: mergeWhereClauses(
    { id: Number(mangaId) || 0 },
    getUploaderScope(req),
    options.where || {}
  ),
});

const normalizeCategoryIds = categoryIds => {
  if (!Array.isArray(categoryIds)) return [];
  return categoryIds
    .map(id => Number(id))
    .filter(id => Number.isInteger(id) && id > 0);
};

const normalizeBooleanInput = value => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;

  const normalized = String(value ?? '').trim().toLowerCase();
  return ['1', 'true', 'yes', 'on', 'active'].includes(normalized);
};

const makeSlug = value => value
  .toString()
  .trim()
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/g, 'd')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');

const findManga = async id => Manga.findByPk(id, { include: mangaInclude });

const getHeroSlideInclude = () => [{
  model: Manga,
  attributes: ['id', 'title', 'slug', 'author', 'cover_image', 'banner_image', 'description', 'status'],
}];

const normalizeListSearch = value => String(value || '').trim().replace(/\s+/g, ' ').slice(0, 100);

const getPaginationParams = (req, defaultLimit = 20, maxLimit = 100) => {
  const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || defaultLimit, 1), maxLimit);
  return {
    hasPagination,
    page,
    limit,
    offset: (page - 1) * limit,
  };
};

const makePaginationPayload = (items, totalItems, page, limit) => ({
  items,
  pagination: {
    page,
    limit,
    totalItems,
    totalPages: Math.max(1, Math.ceil(totalItems / limit)),
  },
});

const getMangaOrder = sort => {
  switch (String(sort || '').toLowerCase()) {
    case 'oldest':
      return [['created_at', 'ASC']];
    case 'views':
    case 'view_desc':
      return [['view_count', 'DESC'], ['created_at', 'DESC']];
    case 'title':
    case 'title_asc':
      return [['title', 'ASC']];
    case 'updated':
      return [['updated_at', 'DESC']];
    default:
      return [['created_at', 'DESC']];
  }
};

const getMangaListQuery = req => {
  const whereClauses = [getUploaderScope(req)];
  const keyword = normalizeListSearch(req.query.search || req.query.q);
  const status = String(req.query.status || '').trim();
  const categoryId = Number(req.query.categoryId || req.query.category_id);

  if (keyword) {
    whereClauses.push({
      [Op.or]: [
      { title: { [Op.like]: `%${keyword}%` } },
      { alternative_names: { [Op.like]: `%${keyword}%` } },
      { author: { [Op.like]: `%${keyword}%` } },
      ],
    });
  }

  if (['ongoing', 'completed'].includes(status)) {
    whereClauses.push({ status });
  }

  const include = mangaInclude.map(item => ({ ...item }));
  if (categoryId) {
    include[0] = {
      ...include[0],
      where: { id: categoryId },
      required: true,
    };
  }

  return {
    where: mergeWhereClauses(...whereClauses),
    include,
    order: getMangaOrder(req.query.sort),
  };
};

const getChapterOrder = sort => {
  switch (String(sort || '').toLowerCase()) {
    case 'newest':
      return [['created_at', 'DESC']];
    case 'oldest':
      return [['created_at', 'ASC']];
    case 'views':
      return [['view_count', 'DESC'], ['chapter_number', 'ASC']];
    case 'number_desc':
      return [['chapter_number', 'DESC']];
    default:
      return [['chapter_number', 'ASC']];
  }
};

const getChapterListQuery = (req, mangaId) => {
  const where = { manga_id: mangaId };
  const keyword = normalizeListSearch(req.query.search || req.query.q);
  const chapterType = String(req.query.chapterType || req.query.chapter_type || '').trim();

  if (keyword) {
    where[Op.or] = [
      { title: { [Op.like]: `%${keyword}%` } },
      sequelize.where(sequelize.cast(sequelize.col('Chapter.chapter_number'), 'CHAR'), {
        [Op.like]: `%${keyword}%`,
      }),
    ];
  }

  if (['image', 'text'].includes(chapterType)) where.chapter_type = chapterType;

  return {
    where,
    order: getChapterOrder(req.query.sort),
  };
};

const normalizeChapterType = value => (
  String(value || 'image').trim().toLowerCase() === 'text' ? 'text' : 'image'
);

const getChapterContentStats = content => {
  const cleanContent = String(content || '').replace(/^\uFEFF/, '').trim();
  const words = cleanContent ? cleanContent.split(/\s+/).filter(Boolean).length : 0;
  return {
    content: cleanContent,
    word_count: words,
    reading_time_minutes: Math.max(1, Math.ceil(words / 450)),
  };
};

const saveChapterContent = async (chapterId, content) => {
  const stats = getChapterContentStats(content);
  if (!stats.content) return null;

  const [row] = await ChapterContent.findOrCreate({
    where: { chapter_id: chapterId },
    defaults: {
      chapter_id: chapterId,
      ...stats,
    },
  });

  if (row.content !== stats.content) {
    await row.update(stats);
  }

  return row;
};

const formatSqlDate = value => value.toISOString().slice(0, 10);

const getPeriodStart = daysBack => {
  const date = new Date();
  date.setDate(date.getDate() - daysBack);
  date.setHours(0, 0, 0, 0);
  return date;
};

const getRecentViewStats = async () => {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    date.setHours(0, 0, 0, 0);
    return formatSqlDate(date);
  });

  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - 6);
  fromDate.setHours(0, 0, 0, 0);

  const rows = await ViewLog.findAll({
    where: {
      created_at: { [Op.gte]: fromDate },
    },
    attributes: [
      [sequelize.fn('DATE', sequelize.col('created_at')), 'date'],
      'target_type',
      [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
    ],
    group: [sequelize.fn('DATE', sequelize.col('created_at')), 'target_type'],
    raw: true,
  });

  const countMap = rows.reduce((map, row) => {
    const date = row.date instanceof Date ? formatSqlDate(row.date) : String(row.date);
    map[`${date}:${row.target_type}`] = Number(row.count) || 0;
    return map;
  }, {});

  return days.map(date => {
    const manga = countMap[`${date}:manga`] || 0;
    const chapter = countMap[`${date}:chapter`] || 0;
    return {
      date,
      manga,
      chapter,
      total: manga + chapter,
    };
  });
};

const countViewsByTarget = async fromDate => {
  const rows = await ViewLog.findAll({
    where: {
      created_at: { [Op.gte]: fromDate },
    },
    attributes: [
      'target_type',
      [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
    ],
    group: ['target_type'],
    raw: true,
  });

  return rows.reduce((result, row) => {
    result[row.target_type] = Number(row.count) || 0;
    return result;
  }, { manga: 0, chapter: 0 });
};

const getTopGrowthMangas = async () => {
  const rows = await ViewLog.findAll({
    where: {
      target_type: 'manga',
      manga_id: { [Op.ne]: null },
      created_at: { [Op.gte]: getPeriodStart(6) },
    },
    attributes: [
      'manga_id',
      [sequelize.fn('COUNT', sequelize.col('id')), 'recent_views'],
    ],
    group: ['manga_id'],
    order: [[sequelize.literal('recent_views'), 'DESC']],
    limit: 5,
    raw: true,
  });

  const mangaIds = rows.map(row => row.manga_id).filter(Boolean);
  if (!mangaIds.length) return [];

  const mangas = await Manga.findAll({
    where: { id: { [Op.in]: mangaIds } },
    attributes: ['id', 'title', 'slug', 'author', 'view_count'],
  });
  const mangaMap = new Map(mangas.map(manga => [Number(manga.id), manga.toJSON()]));

  return rows
    .map(row => ({
      ...mangaMap.get(Number(row.manga_id)),
      recent_views: Number(row.recent_views) || 0,
    }))
    .filter(item => item.id);
};

const commentAdminInclude = [
  {
    model: User,
    attributes: ['id', 'username', 'email', 'role_id'],
  },
  {
    model: Manga,
    attributes: ['id', 'title', 'slug'],
  },
  {
    model: Chapter,
    attributes: ['id', 'chapter_number', 'slug', 'title'],
  },
  {
    model: CommentSticker,
    as: 'Sticker',
    attributes: ['id', 'name', 'image_url', 'public_id', 'type', 'status'],
  },
];

const reportAdminInclude = [
  {
    model: User,
    as: 'Reporter',
    attributes: ['id', 'username', 'email', 'role_id'],
  },
  {
    model: Comment,
    include: commentAdminInclude,
  },
];

module.exports = {
  mangaInclude,
  userSafeAttributes,
  isAdminUser,
  isUploaderUser,
  getUploaderScope,
  mergeWhereClauses,
  requireAdminOnly,
  findManageableManga,
  normalizeCategoryIds,
  makeSlug,
  findManga,
  normalizeListSearch,
  getPaginationParams,
  makePaginationPayload,
  getMangaOrder,
  getMangaListQuery,
  getChapterOrder,
  getChapterListQuery,
  normalizeChapterType,
  getChapterContentStats,
  saveChapterContent,
  formatSqlDate,
  getPeriodStart,
  getRecentViewStats,
  countViewsByTarget,
  getTopGrowthMangas,
  commentAdminInclude,
  reportAdminInclude,
  normalizeBooleanInput,
  getHeroSlideInclude,
};
