const {
  Manga,
  Category,
  Chapter,
  Comment,
  CommentReaction,
  CommentSticker,
  Favorite,
  MangaRating,
  User,
  ViewLog,
  sequelize,
} = require('../models');
const { Op } = require('sequelize');

const VALID_COMMENT_REACTIONS = ['like', 'love', 'haha', 'sad', 'angry'];
const VIEW_DEDUP_WINDOW_MS = Number(process.env.VIEW_DEDUP_WINDOW_MS || 5 * 60 * 1000);
const COMMENT_COOLDOWN_MS = Number(process.env.COMMENT_COOLDOWN_MS || 10 * 1000);
const includeMangaDetails = [
  {
    model: Category,
    through: { attributes: [] },
  },
  {
    model: Chapter,
    attributes: ['id', 'chapter_number', 'slug', 'title', 'view_count', 'created_at'],
  },
];

const addMangaStats = async (manga) => {
  const data = manga.toJSON ? manga.toJSON() : manga;
  const [commentsCount, followersCount, ratingCount, ratingSum] = await Promise.all([
    Comment.count({ where: { manga_id: data.id, status: 'visible' } }),
    Favorite.count({ where: { manga_id: data.id } }),
    MangaRating.count({ where: { manga_id: data.id } }),
    MangaRating.sum('score', { where: { manga_id: data.id } }),
  ]);
  const ratingAverage = ratingCount ? Number((Number(ratingSum || 0) / ratingCount).toFixed(1)) : 0;

  return {
    ...data,
    comments_count: commentsCount,
    followers_count: followersCount,
    rating_average: ratingAverage,
    rating_count: ratingCount,
  };
};


const getClientIp = req => {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) return String(forwarded).split(',')[0].trim().slice(0, 45);
  return String(req.ip || req.socket?.remoteAddress || '').replace(/^::ffff:/, '').slice(0, 45);
};

const getViewIdentityWhere = req => {
  if (req.user?.id) return { user_id: req.user.id };
  return { ip_address: getClientIp(req) || null };
};

const shouldCountView = async (req, baseWhere) => {
  const recentAt = new Date(Date.now() - VIEW_DEDUP_WINDOW_MS);
  const recentView = await ViewLog.findOne({
    where: {
      ...baseWhere,
      ...getViewIdentityWhere(req),
      created_at: { [Op.gte]: recentAt },
    },
  });

  return !recentView;
};

const createViewLog = (req, values) => ViewLog.create({
  ...values,
  user_id: req.user?.id || null,
  ip_address: getClientIp(req) || null,
  user_agent: String(req.headers['user-agent'] || '').slice(0, 255) || null,
});

const getIdentifierWhere = identifier => {
  const value = String(identifier || '').trim();
  return /^\d+$/.test(value)
    ? { [Op.or]: [{ id: Number(value) }, { slug: value }] }
    : { slug: value };
};

const findMangaByIdentifier = (identifier, options = {}) => Manga.findOne({
  ...options,
  where: {
    ...(options.where || {}),
    ...getIdentifierWhere(identifier),
  },
});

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
  const where = {};
  const keyword = normalizeSearchQuery(req.query.search || req.query.q);
  const status = String(req.query.status || '').trim();
  const categoryId = Number(req.query.categoryId || req.query.category_id);

  if (keyword) {
    where[Op.or] = [
      { title: { [Op.like]: `%${keyword}%` } },
      { alternative_names: { [Op.like]: `%${keyword}%` } },
      { author: { [Op.like]: `%${keyword}%` } },
    ];
  }

  if (['ongoing', 'completed'].includes(status)) where.status = status;

  const include = includeMangaDetails.map(item => ({ ...item }));
  if (categoryId) {
    include[0] = {
      ...include[0],
      where: { id: categoryId },
      required: true,
    };
  }

  return {
    where,
    include,
    order: getMangaOrder(req.query.sort),
  };
};

const normalizeSearchQuery = value => String(value || '')
  .trim()
  .replace(/\s+/g, ' ')
  .slice(0, 100);

const normalizeVietnameseText = value => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[đĐ]/g, 'd')
  .toLowerCase();

const makeBooleanSearchQuery = value => normalizeSearchQuery(value)
  .split(' ')
  .filter(word => word.length >= 2)
  .map(word => `+${word.replace(/[+\-<>()~*"@]/g, '')}*`)
  .join(' ');

const mapSearchRow = row => {
  const categories = row.category_names
    ? String(row.category_names).split('|||').filter(Boolean).map((name, index) => ({
      id: row.category_ids ? Number(String(row.category_ids).split('|||')[index]) || undefined : undefined,
      name,
    }))
    : [];

  const latestChapter = row.latest_chapter_number ? {
    id: row.latest_chapter_id,
    chapter_number: row.latest_chapter_number,
    slug: row.latest_chapter_slug,
    title: row.latest_chapter_title,
    view_count: row.latest_chapter_view_count || 0,
  } : null;

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    alternative_names: row.alternative_names,
    description: row.description,
    cover_image: row.cover_image,
    author: row.author,
    status: row.status,
    view_count: Number(row.view_count) || 0,
    created_at: row.created_at,
    updated_at: row.updated_at,
    relevance: Number(row.relevance) || 0,
    matched_fields: String(row.matched_fields || '').split(',').filter(Boolean),
    Categories: categories,
    Chapters: latestChapter ? [latestChapter] : [],
    latest_chapter: latestChapter,
  };
};

const getFallbackLatestChapter = manga => {
  const chapters = Array.isArray(manga.Chapters) ? manga.Chapters : [];
  return [...chapters].sort((a, b) => Number(b.chapter_number || 0) - Number(a.chapter_number || 0))[0] || null;
};

const buildFallbackSearchItem = (manga, keyword) => {
  const data = manga.toJSON ? manga.toJSON() : manga;
  const categories = Array.isArray(data.Categories) ? data.Categories : [];
  const normalizedKeyword = normalizeVietnameseText(keyword);
  const title = normalizeVietnameseText(data.title);
  const alternativeNames = normalizeVietnameseText(data.alternative_names);
  const author = normalizeVietnameseText(data.author);
  const categoryText = normalizeVietnameseText(categories.map(category => category.name).join(' '));
  const description = normalizeVietnameseText(data.description);

  let relevance = 0;
  const matchedFields = [];

  if (title === normalizedKeyword) relevance += 110;
  if (title.startsWith(normalizedKeyword)) relevance += 70;
  if (title.includes(normalizedKeyword)) {
    relevance += 42;
    matchedFields.push('title');
  }
  if (alternativeNames.includes(normalizedKeyword)) {
    relevance += 34;
    matchedFields.push('alternative_names');
  }
  if (author.includes(normalizedKeyword)) {
    relevance += 26;
    matchedFields.push('author');
  }
  if (categoryText.includes(normalizedKeyword)) {
    relevance += 24;
    matchedFields.push('category');
  }
  if (description.includes(normalizedKeyword)) relevance += 8;

  if (relevance <= 0) return null;

  const latestChapter = getFallbackLatestChapter(data);
  return {
    ...data,
    relevance: relevance + Math.min((Number(data.view_count) || 0) / 10000, 8),
    matched_fields: [...new Set(matchedFields)],
    Chapters: latestChapter ? [latestChapter] : [],
    latest_chapter: latestChapter,
  };
};

const getFallbackSearchResults = async (keyword, existingIds, limit) => {
  const mangas = await Manga.findAll({
    include: includeMangaDetails,
    order: [['view_count', 'DESC']],
  });

  return mangas
    .filter(manga => !existingIds.has(Number(manga.id)))
    .map(manga => buildFallbackSearchItem(manga, keyword))
    .filter(Boolean)
    .sort((a, b) => Number(b.relevance || 0) - Number(a.relevance || 0))
    .slice(0, limit);
};

const commentInclude = [
  {
    model: User,
    attributes: ['id', 'username', 'avatar', 'role_id'],
  },
  {
    model: CommentSticker,
    as: 'Sticker',
    attributes: ['id', 'name', 'image_url', 'public_id', 'type', 'status'],
  },
];

const enrichCommentsWithReactions = async (comments, userId = null) => {
  const rows = Array.isArray(comments) ? comments : [comments];
  const commentIds = rows.map(comment => comment.id).filter(Boolean);

  if (!commentIds.length) return Array.isArray(comments) ? [] : null;

  const reactionRows = await CommentReaction.findAll({
    where: { comment_id: { [Op.in]: commentIds } },
    attributes: [
      'comment_id',
      'reaction_type',
      [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
    ],
    group: ['comment_id', 'reaction_type'],
    raw: true,
  });

  const countMap = reactionRows.reduce((map, row) => {
    const commentId = Number(row.comment_id);
    if (!map[commentId]) map[commentId] = {};
    map[commentId][row.reaction_type] = Number(row.count);
    return map;
  }, {});

  let userReactionMap = {};
  if (userId) {
    const userReactions = await CommentReaction.findAll({
      where: {
        comment_id: { [Op.in]: commentIds },
        user_id: userId,
      },
      raw: true,
    });

    userReactionMap = userReactions.reduce((map, reaction) => {
      map[Number(reaction.comment_id)] = reaction.reaction_type;
      return map;
    }, {});
  }

  const enriched = rows.map(comment => {
    const data = comment.toJSON ? comment.toJSON() : comment;
    return {
      ...data,
      reaction_counts: countMap[Number(data.id)] || {},
      current_user_reaction: userReactionMap[Number(data.id)] || null,
    };
  });

  return Array.isArray(comments) ? enriched : enriched[0];
};

const buildCommentTree = (comments) => {
  const map = new Map();

  comments.forEach((comment) => {
    map.set(Number(comment.id), { ...comment, replies: [] });
  });

  const roots = [];
  comments.forEach((comment) => {
    const item = map.get(Number(comment.id));
    const parentId = Number(comment.parent_id);

    if (comment.parent_id && map.has(parentId)) {
      map.get(parentId).replies.push(item);
    } else if (!comment.parent_id) {
      roots.push(item);
    }
  });

  const sortReplies = (items) => {
    items.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    items.forEach(item => sortReplies(item.replies || []));
  };

  roots.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  roots.forEach(root => sortReplies(root.replies || []));

  return roots;
};

const normalizeId = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
};

const normalizeProgressPercent = value => {
  if (value === undefined || value === null || value === '') return null;
  const percent = Number(value);
  if (!Number.isFinite(percent)) return null;
  return Math.min(Math.max(percent, 0), 100);
};

const normalizeScrollPosition = value => {
  if (value === undefined || value === null || value === '') return null;
  const position = Number(value);
  if (!Number.isFinite(position)) return null;
  return Math.max(Math.round(position), 0);
};

const normalizeRatingScore = value => {
  const score = Number(value);
  if (!Number.isInteger(score) || score < 1 || score > 5) return null;
  return score;
};

const getCommentSortDirection = (req) => (
  String(req.query.sort || req.query.order || '').toLowerCase() === 'oldest' ? 'ASC' : 'DESC'
);

const favoriteInclude = [
  {
    model: Manga,
    attributes: ['id', 'title', 'slug', 'author', 'status', 'cover_image', 'view_count'],
    include: [
      {
        model: Category,
        through: { attributes: [] },
      },
      {
        model: Chapter,
        attributes: ['id', 'chapter_number', 'slug', 'title', 'view_count', 'created_at'],
      },
    ],
  },
];

const getRatingPayload = async (manga, userId = null) => {
  const [ratingCount, ratingSum, userRating] = await Promise.all([
    MangaRating.count({ where: { manga_id: manga.id } }),
    MangaRating.sum('score', { where: { manga_id: manga.id } }),
    userId
      ? MangaRating.findOne({ where: { manga_id: manga.id, user_id: userId } })
      : null,
  ]);
  const ratingAverage = ratingCount ? Number((Number(ratingSum || 0) / ratingCount).toFixed(1)) : 0;

  return {
    manga_id: manga.id,
    rating_average: ratingAverage,
    rating_count: ratingCount,
    current_user_rating: userRating ? userRating.score : null,
  };
};

const validateCommentPayload = async (req, mangaIdFromParams = null) => {
  const mangaId = normalizeId(
    mangaIdFromParams ||
    req.body.mangaId ||
    req.body.manga_id ||
    req.body.storyId ||
    req.body.story_id
  );
  const chapterIdInput = normalizeId(req.body.chapterId || req.body.chapter_id);
  const stickerId = normalizeId(req.body.stickerId || req.body.sticker_id);
  const parentInput = normalizeId(req.body.parentId || req.body.parent_id);
  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';

  if (!mangaId) return { error: { status: 400, message: 'Thiếu ID truyện' } };
  if (!content && !stickerId) {
    return { error: { status: 400, message: 'Bình luận cần có nội dung hoặc sticker' } };
  }
  if (content.length > 1000) {
    return { error: { status: 400, message: 'Bình luận tối đa 1000 ký tự' } };
  }

  const manga = await Manga.findByPk(mangaId);
  if (!manga) return { error: { status: 404, message: 'Không tìm thấy truyện' } };

  let chapterId = chapterIdInput;
  if (chapterId) {
    const chapter = await Chapter.findByPk(chapterId);
    if (!chapter || Number(chapter.manga_id) !== Number(manga.id)) {
      return { error: { status: 400, message: 'Chapter không thuộc truyện này' } };
    }
  }

  let sticker = null;
  if (stickerId) {
    sticker = await CommentSticker.findOne({
      where: { id: stickerId, status: 'active' },
    });
    if (!sticker) {
      return { error: { status: 400, message: 'Sticker không hợp lệ hoặc đã bị tắt' } };
    }
  }

  let parentId = null;
  if (parentInput) {
    const parentComment = await Comment.findByPk(parentInput);
    if (!parentComment || Number(parentComment.manga_id) !== Number(manga.id)) {
      return { error: { status: 400, message: 'Bình luận gốc không hợp lệ' } };
    }
    if (parentComment.status !== 'visible') {
      return { error: { status: 400, message: 'Không thể trả lời bình luận đã bị ẩn hoặc xóa' } };
    }
    if (chapterId && parentComment.chapter_id && Number(parentComment.chapter_id) !== Number(chapterId)) {
      return { error: { status: 400, message: 'Bình luận gốc không thuộc chapter này' } };
    }
    if (parentComment.chapter_id && !chapterId) {
      chapterId = parentComment.chapter_id;
    }

    parentId = parentComment.id;
  }

  return {
    manga,
    values: {
      manga_id: manga.id,
      chapter_id: chapterId,
      parent_id: parentId,
      sticker_id: sticker?.id || null,
      content: content || null,
    },
  };
};

module.exports = {
  VALID_COMMENT_REACTIONS,
  VIEW_DEDUP_WINDOW_MS,
  COMMENT_COOLDOWN_MS,
  includeMangaDetails,
  addMangaStats,
  getClientIp,
  getViewIdentityWhere,
  shouldCountView,
  createViewLog,
  getIdentifierWhere,
  findMangaByIdentifier,
  getPaginationParams,
  makePaginationPayload,
  getMangaOrder,
  getMangaListQuery,
  normalizeSearchQuery,
  normalizeVietnameseText,
  makeBooleanSearchQuery,
  mapSearchRow,
  getFallbackLatestChapter,
  buildFallbackSearchItem,
  getFallbackSearchResults,
  commentInclude,
  enrichCommentsWithReactions,
  buildCommentTree,
  normalizeId,
  normalizeProgressPercent,
  normalizeScrollPosition,
  normalizeRatingScore,
  getCommentSortDirection,
  favoriteInclude,
  getRatingPayload,
  validateCommentPayload,
};
