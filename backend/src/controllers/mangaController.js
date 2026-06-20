const {
  Manga,
  Category,
  Chapter,
  ChapterContent,
  ChapterImage,
  Comment,
  CommentReaction,
  CommentReport,
  CommentSticker,
  Favorite,
  HeroSlide,
  MangaRating,
  ReadingHistory,
  sequelize,
  User,
  ViewLog,
} = require('../models');
const { Op, QueryTypes } = require('sequelize');
const { parseChapterNumberFromSlug } = require('../utils/slug');
const {
  VALID_COMMENT_REACTIONS,
  VIEW_DEDUP_WINDOW_MS,
  COMMENT_COOLDOWN_MS,
  includeMangaDetails,
  addMangaStats,
  shouldCountView,
  createViewLog,
  getIdentifierWhere,
  findMangaByIdentifier,
  getPaginationParams,
  makePaginationPayload,
  getMangaListQuery,
  normalizeSearchQuery,
  makeBooleanSearchQuery,
  mapSearchRow,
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
} = require('./mangaController.support');
const getHeroSlides = async (req, res) => {
  try {
    const slides = await HeroSlide.findAll({
      where: { is_active: true },
      include: [
        {
          model: Manga,
          attributes: ['id', 'title', 'slug', 'author', 'status', 'cover_image', 'banner_image', 'description', 'view_count'],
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
      ],
      order: [['sort_order', 'ASC'], ['created_at', 'DESC']],
    });

    res.json(slides);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};


const getMangas = async (req, res) => {
  try {
    const { hasPagination, page, limit, offset } = getPaginationParams(req);
    const query = getMangaListQuery(req);

    if (!hasPagination) {
      const mangas = await Manga.findAll(query);
      return res.json(await Promise.all(mangas.map(addMangaStats)));
    }

    const { rows, count } = await Manga.findAndCountAll({
      ...query,
      limit,
      offset,
      distinct: true,
    });
    const items = await Promise.all(rows.map(addMangaStats));
    res.json(makePaginationPayload(items, count, page, limit));
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};


const searchMangas = async (req, res) => {
  try {
    const keyword = normalizeSearchQuery(req.query.q || req.query.keyword);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
    const mode = String(req.query.mode || '').toLowerCase();

    if (!keyword) return res.json([]);

    const like = `%${keyword}%`;
    const prefix = `${keyword}%`;
    const booleanQuery = makeBooleanSearchQuery(keyword) || keyword;

    const rows = await sequelize.query(
      `
      SELECT
        m.id,
        m.title,
        m.slug,
        m.alternative_names,
        m.description,
        m.cover_image,
        m.author,
        m.status,
        m.view_count,
        m.created_at,
        m.updated_at,
        GROUP_CONCAT(DISTINCT c.id ORDER BY c.name SEPARATOR '|||') AS category_ids,
        GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR '|||') AS category_names,
        latest_chapter.id AS latest_chapter_id,
        latest_chapter.chapter_number AS latest_chapter_number,
        latest_chapter.slug AS latest_chapter_slug,
        latest_chapter.title AS latest_chapter_title,
        latest_chapter.view_count AS latest_chapter_view_count,
        CONCAT_WS(',',
          IF(LOWER(m.title) LIKE LOWER(:like), 'title', NULL),
          IF(LOWER(COALESCE(m.alternative_names, '')) LIKE LOWER(:like), 'alternative_names', NULL),
          IF(LOWER(COALESCE(m.author, '')) LIKE LOWER(:like), 'author', NULL),
          IF(MAX(CASE WHEN LOWER(COALESCE(c.name, '')) LIKE LOWER(:like) THEN 1 ELSE 0 END) = 1, 'category', NULL)
        ) AS matched_fields,
        (
          CASE WHEN LOWER(m.title) = LOWER(:keyword) THEN 120 ELSE 0 END +
          CASE WHEN LOWER(m.title) LIKE LOWER(:prefix) THEN 80 ELSE 0 END +
          CASE WHEN LOWER(m.title) LIKE LOWER(:like) THEN 45 ELSE 0 END +
          CASE WHEN LOWER(COALESCE(m.alternative_names, '')) LIKE LOWER(:like) THEN 36 ELSE 0 END +
          CASE WHEN LOWER(COALESCE(m.author, '')) LIKE LOWER(:like) THEN 28 ELSE 0 END +
          MAX(CASE WHEN LOWER(COALESCE(c.name, '')) LIKE LOWER(:like) THEN 24 ELSE 0 END) +
          MATCH(m.title, m.author, m.alternative_names, m.description) AGAINST(:booleanQuery IN BOOLEAN MODE) * 10 +
          LEAST(COALESCE(m.view_count, 0) / 10000, 8)
        ) AS relevance
      FROM mangas m
      LEFT JOIN manga_categories mc ON mc.manga_id = m.id
      LEFT JOIN categories c ON c.id = mc.category_id
      LEFT JOIN chapters latest_chapter
        ON latest_chapter.id = (
          SELECT ch.id
          FROM chapters ch
          WHERE ch.manga_id = m.id
          ORDER BY ch.chapter_number DESC, ch.id DESC
          LIMIT 1
        )
      GROUP BY
        m.id, m.title, m.slug, m.alternative_names, m.description, m.cover_image, m.author,
        m.status, m.view_count, m.created_at, m.updated_at,
        latest_chapter.id, latest_chapter.chapter_number, latest_chapter.slug, latest_chapter.title, latest_chapter.view_count
      HAVING
        LOWER(m.title) LIKE LOWER(:like)
        OR LOWER(COALESCE(m.alternative_names, '')) LIKE LOWER(:like)
        OR LOWER(COALESCE(m.author, '')) LIKE LOWER(:like)
        OR MAX(CASE WHEN LOWER(COALESCE(c.name, '')) LIKE LOWER(:like) THEN 1 ELSE 0 END) = 1
        OR MATCH(m.title, m.author, m.alternative_names, m.description) AGAINST(:booleanQuery IN BOOLEAN MODE) > 0
      ORDER BY relevance DESC, m.view_count DESC, m.updated_at DESC
      LIMIT :limit
      `,
      {
        replacements: {
          keyword,
          like,
          prefix,
          booleanQuery,
          limit,
        },
        type: QueryTypes.SELECT,
      }
    );

    const mappedRows = rows.map(mapSearchRow);
    if (mappedRows.length < limit) {
      const existingIds = new Set(mappedRows.map(item => Number(item.id)));
      const fallbackRows = await getFallbackSearchResults(keyword, existingIds, limit - mappedRows.length);
      mappedRows.push(...fallbackRows);
      mappedRows.sort((a, b) => Number(b.relevance || 0) - Number(a.relevance || 0));
    }

    if (mode === 'suggest') {
      return res.json(mappedRows.map(item => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        alternative_names: item.alternative_names,
        author: item.author,
        cover_image: item.cover_image,
        status: item.status,
        relevance: item.relevance,
        matched_fields: item.matched_fields,
        latest_chapter: item.latest_chapter,
        Chapters: item.Chapters,
        Categories: item.Categories,
      })));
    }

    res.json(mappedRows);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const getMangaById = async (req, res) => {
  try {
    const manga = await findMangaByIdentifier(req.params.id || req.params.identifier, {
      include: includeMangaDetails,
      order: [[Chapter, 'chapter_number', 'ASC']],
    });

    if (!manga) return res.status(404).json({ message: 'Không tìm thấy truyện' });

    res.json(await addMangaStats(manga));
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const getChapterById = async (req, res) => {
  try {
    const chapterInclude = [
      {
        model: Manga,
        attributes: ['id', 'title', 'slug', 'author', 'status', 'cover_image'],
        include: [
          {
            model: Category,
            through: { attributes: [] },
          },
        ],
      },
      {
        model: ChapterImage,
        attributes: ['id', 'image_url', 'page_number'],
        separate: true,
        order: [['page_number', 'ASC']],
      },
      {
        model: ChapterContent,
        attributes: ['id', 'content', 'word_count', 'reading_time_minutes', 'updated_at'],
      },
    ];

    let chapter;
    if (req.params.mangaSlug && req.params.chapterSlug) {
      const mangaIdentifier = String(req.params.mangaSlug).trim();
      const chapterIdentifier = String(req.params.chapterSlug).trim();
      const chapterNumber = parseChapterNumberFromSlug(chapterIdentifier);
      const mangaWhere = getIdentifierWhere(mangaIdentifier);

      chapter = await Chapter.findOne({
        where: {
          [Op.and]: [
            chapterNumber ? { chapter_number: chapterNumber } : { slug: chapterIdentifier },
          ],
        },
        include: chapterInclude.map(item => {
          if (item.model !== Manga) return item;
          return {
            ...item,
            where: mangaWhere,
            required: true,
          };
        }),
      });
    } else {
      chapter = await Chapter.findByPk(req.params.id, {
        include: chapterInclude,
      });
    }

    if (!chapter) return res.status(404).json({ message: 'Không tìm thấy chapter' });

    res.json(chapter);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const increaseMangaView = async (req, res) => {
  try {
    const manga = await findMangaByIdentifier(req.params.id);
    if (!manga) return res.status(404).json({ message: 'Không tìm thấy truyện' });

    const counted = await shouldCountView(req, {
      target_type: 'manga',
      manga_id: manga.id,
    });

    if (counted) {
      await manga.increment('view_count');
      await createViewLog(req, {
        target_type: 'manga',
        manga_id: manga.id,
      });
    }
    await manga.reload();

    res.json({
      id: manga.id,
      view_count: manga.view_count,
      counted,
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const increaseChapterView = async (req, res) => {
  try {
    const chapter = await Chapter.findByPk(req.params.id);
    if (!chapter) return res.status(404).json({ message: 'Không tìm thấy chapter' });

    const counted = await shouldCountView(req, {
      target_type: 'chapter',
      chapter_id: chapter.id,
    });

    if (counted) {
      await chapter.increment('view_count');
      await createViewLog(req, {
        target_type: 'chapter',
        manga_id: chapter.manga_id,
        chapter_id: chapter.id,
      });
    }
    await chapter.reload();

    res.json({
      id: chapter.id,
      view_count: chapter.view_count,
      counted,
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};


const getCommentsByManga = async (req, res) => {
  try {
    const manga = await findMangaByIdentifier(req.params.id || req.params.mangaId);
    if (!manga) return res.status(404).json({ message: 'Không tìm thấy truyện' });

    const where = { manga_id: manga.id, status: 'visible' };
    const chapterId = normalizeId(req.query.chapterId || req.query.chapter_id);
    if (chapterId) where.chapter_id = chapterId;

    const comments = await Comment.findAll({
      where,
      include: commentInclude,
      order: [['created_at', getCommentSortDirection(req)]],
    });

    const enrichedComments = await enrichCommentsWithReactions(comments, req.user?.id);
    res.json(buildCommentTree(enrichedComments));
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const getCommentsByChapter = async (req, res) => {
  try {
    const chapterId = normalizeId(req.params.chapterId || req.params.id);
    if (!chapterId) return res.status(400).json({ message: 'Thiếu chapterId' });

    const chapter = await Chapter.findByPk(chapterId);
    if (!chapter) return res.status(404).json({ message: 'Không tìm thấy chapter' });

    const comments = await Comment.findAll({
      where: { chapter_id: chapter.id, status: 'visible' },
      include: commentInclude,
      order: [['created_at', getCommentSortDirection(req)]],
    });

    const enrichedComments = await enrichCommentsWithReactions(comments, req.user?.id);
    res.json(buildCommentTree(enrichedComments));
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const createComment = async (req, res) => {
  try {
    const payload = await validateCommentPayload(req, req.params.id || req.params.mangaId);
    if (payload.error) return res.status(payload.error.status).json({ message: payload.error.message });

    const recentComment = await Comment.findOne({
      where: {
        user_id: req.user.id,
        created_at: {
          [Op.gte]: new Date(Date.now() - COMMENT_COOLDOWN_MS),
        },
      },
      order: [['created_at', 'DESC']],
    });
    if (recentComment) {
      return res.status(429).json({ message: 'Bạn đang bình luận quá nhanh, vui lòng thử lại sau.' });
    }

    const comment = await Comment.create({
      user_id: req.user.id,
      ...payload.values,
      status: 'visible',
    });

    const createdComment = await Comment.findByPk(comment.id, {
      include: commentInclude,
    });

    res.status(201).json(await enrichCommentsWithReactions(createdComment, req.user.id));
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const updateComment = async (req, res) => {
  try {
    const comment = await Comment.findByPk(req.params.commentId);
    if (!comment) return res.status(404).json({ message: 'Không tìm thấy bình luận' });

    const isOwner = Number(comment.user_id) === Number(req.user.id);
    if (!isOwner) {
      return res.status(403).json({ message: 'Chỉ chủ bình luận mới được sửa bình luận này' });
    }
    if (comment.status !== 'visible') {
      return res.status(400).json({ message: 'Không thể sửa bình luận đã bị ẩn hoặc xóa' });
    }

    const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
    const stickerId = normalizeId(req.body.stickerId || req.body.sticker_id);
    if (!content && !stickerId) {
      return res.status(400).json({ message: 'Bình luận cần có nội dung hoặc sticker' });
    }
    if (content.length > 1000) return res.status(400).json({ message: 'Bình luận tối đa 1000 ký tự' });

    if (stickerId) {
      const sticker = await CommentSticker.findOne({
        where: { id: stickerId, status: 'active' },
      });
      if (!sticker) return res.status(400).json({ message: 'Sticker không hợp lệ hoặc đã bị tắt' });
      comment.sticker_id = sticker.id;
    } else {
      comment.sticker_id = null;
    }

    comment.content = content || null;
    await comment.save();

    const updatedComment = await Comment.findByPk(comment.id, {
      include: commentInclude,
    });

    res.json(await enrichCommentsWithReactions(updatedComment, req.user.id));
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findByPk(req.params.commentId);
    if (!comment) return res.status(404).json({ message: 'Không tìm thấy bình luận' });

    const isOwner = Number(comment.user_id) === Number(req.user.id);
    const isAdmin = Number(req.user.role_id) === 1;
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'Không có quyền xóa bình luận này' });
    }

    await comment.update({ status: 'deleted' });
    res.json({ message: 'Đã xóa bình luận' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const setCommentReaction = async (req, res) => {
  try {
    const { reaction_type } = req.body;
    if (!VALID_COMMENT_REACTIONS.includes(reaction_type)) {
      return res.status(400).json({ message: 'Loại reaction không hợp lệ' });
    }

    const comment = await Comment.findByPk(req.params.commentId);
    if (!comment) return res.status(404).json({ message: 'Không tìm thấy bình luận' });
    if (comment.status !== 'visible') {
      return res.status(400).json({ message: 'Không thể thả cảm xúc cho bình luận đã bị ẩn hoặc xóa' });
    }

    const [reaction, created] = await CommentReaction.findOrCreate({
      where: {
        comment_id: comment.id,
        user_id: req.user.id,
      },
      defaults: { reaction_type },
    });

    if (!created && reaction.reaction_type !== reaction_type) {
      reaction.reaction_type = reaction_type;
      await reaction.save();
    }

    const fullComment = await Comment.findByPk(comment.id, { include: commentInclude });
    res.json(await enrichCommentsWithReactions(fullComment, req.user.id));
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const deleteCommentReaction = async (req, res) => {
  try {
    const comment = await Comment.findByPk(req.params.commentId);
    if (!comment) return res.status(404).json({ message: 'Không tìm thấy bình luận' });

    await CommentReaction.destroy({
      where: {
        comment_id: comment.id,
        user_id: req.user.id,
      },
    });

    const fullComment = await Comment.findByPk(comment.id, { include: commentInclude });
    res.json(await enrichCommentsWithReactions(fullComment, req.user.id));
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const getActiveCommentStickers = async (req, res) => {
  try {
    const stickers = await CommentSticker.findAll({
      where: { status: 'active' },
      order: [['created_at', 'DESC']],
    });

    res.json(stickers);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const reportComment = async (req, res) => {
  try {
    const comment = await Comment.findByPk(req.params.commentId);
    if (!comment || comment.status !== 'visible') {
      return res.status(404).json({ message: 'Không tìm thấy bình luận' });
    }

    const reason = String(req.body.reason || '').trim();
    const detail = String(req.body.detail || '').trim();
    if (!reason) return res.status(400).json({ message: 'Vui lòng nhập lý do báo cáo' });
    if (reason.length > 100) return res.status(400).json({ message: 'Lý do báo cáo tối đa 100 ký tự' });
    if (detail.length > 1000) return res.status(400).json({ message: 'Chi tiết báo cáo tối đa 1000 ký tự' });

    const [report, created] = await CommentReport.findOrCreate({
      where: {
        comment_id: comment.id,
        user_id: req.user.id,
      },
      defaults: {
        reason,
        detail: detail || null,
        status: 'pending',
      },
    });

    if (!created) {
      await report.update({
        reason,
        detail: detail || null,
        status: 'pending',
      });
    }

    res.status(created ? 201 : 200).json({
      message: created ? 'Đã gửi báo cáo bình luận' : 'Đã cập nhật báo cáo bình luận',
      report,
    });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};


const getMangaRating = async (req, res) => {
  try {
    const manga = await findMangaByIdentifier(req.params.mangaId);
    if (!manga) return res.status(404).json({ message: 'Không tìm thấy truyện' });

    res.json(await getRatingPayload(manga, req.user.id));
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const setMangaRating = async (req, res) => {
  try {
    const manga = await findMangaByIdentifier(req.params.mangaId);
    if (!manga) return res.status(404).json({ message: 'Không tìm thấy truyện' });

    const score = normalizeRatingScore(req.body.score || req.body.rating);
    if (!score) return res.status(400).json({ message: 'Điểm đánh giá phải từ 1 đến 5 sao' });

    const [rating, created] = await MangaRating.findOrCreate({
      where: { manga_id: manga.id, user_id: req.user.id },
      defaults: {
        manga_id: manga.id,
        user_id: req.user.id,
        score,
      },
    });

    if (!created && rating.score !== score) {
      await rating.update({ score });
    }

    res.status(created ? 201 : 200).json(await getRatingPayload(manga, req.user.id));
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const getFavorites = async (req, res) => {
  try {
    const favorites = await Favorite.findAll({
      where: { user_id: req.user.id },
      include: favoriteInclude,
      order: [['created_at', 'DESC']],
    });

    res.json(favorites);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const getFavoriteStatus = async (req, res) => {
  try {
    const favorite = await Favorite.findOne({
      where: {
        user_id: req.user.id,
        manga_id: req.params.mangaId,
      },
    });

    res.json({ is_favorited: Boolean(favorite) });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const addFavorite = async (req, res) => {
  try {
    const manga = await findMangaByIdentifier(req.params.mangaId);
    if (!manga) return res.status(404).json({ message: 'Không tìm thấy truyện' });

    await Favorite.findOrCreate({
      where: {
        user_id: req.user.id,
        manga_id: manga.id,
      },
    });

    const favorite = await Favorite.findOne({
      where: {
        user_id: req.user.id,
        manga_id: manga.id,
      },
      include: favoriteInclude,
    });

    res.status(201).json(favorite);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const deleteFavorite = async (req, res) => {
  try {
    const deleted = await Favorite.destroy({
      where: {
        user_id: req.user.id,
        manga_id: req.params.mangaId,
      },
    });

    if (!deleted) return res.status(404).json({ message: 'Không tìm thấy truyện đang theo dõi' });
    res.json({ message: 'Đã xóa truyện khỏi danh sách theo dõi' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const clearFavorites = async (req, res) => {
  try {
    await Favorite.destroy({ where: { user_id: req.user.id } });
    res.json({ message: 'Đã xóa tất cả truyện đang theo dõi' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const getReadingHistory = async (req, res) => {
  try {
    const histories = await ReadingHistory.findAll({
      where: { user_id: req.user.id },
      include: [
        {
          model: Manga,
          attributes: ['id', 'title', 'slug', 'author', 'status', 'cover_image', 'view_count'],
          include: [
            {
              model: Category,
              through: { attributes: [] },
            },
          ],
        },
        {
          model: Chapter,
          attributes: ['id', 'chapter_number', 'slug', 'title', 'chapter_type', 'view_count', 'created_at'],
        },
      ],
      order: [['updated_at', 'DESC']],
    });

    res.json(histories);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const getReadingHistoryByManga = async (req, res) => {
  try {
    const manga = await findMangaByIdentifier(req.params.mangaId);
    if (!manga) return res.status(404).json({ message: 'Không tìm thấy truyện' });

    const history = await ReadingHistory.findOne({
      where: { user_id: req.user.id, manga_id: manga.id },
      include: [
        {
          model: Manga,
          attributes: ['id', 'title', 'slug', 'author', 'status', 'cover_image', 'view_count'],
        },
        {
          model: Chapter,
          attributes: ['id', 'chapter_number', 'slug', 'title', 'chapter_type', 'view_count', 'created_at'],
        },
      ],
    });

    res.json(history || null);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const saveReadingHistory = async (req, res) => {
  try {
    const chapterId = req.body.chapter_id || req.body.chapterId;
    const progressPercent = normalizeProgressPercent(req.body.progress_percent ?? req.body.progressPercent);
    const scrollPosition = normalizeScrollPosition(req.body.scroll_position ?? req.body.scrollPosition);
    if (!chapterId) return res.status(400).json({ message: 'Vui lòng chọn chapter' });

    const chapter = await Chapter.findByPk(chapterId);
    if (!chapter) return res.status(404).json({ message: 'Không tìm thấy chapter' });

    const existingHistory = await ReadingHistory.findOne({
      where: { user_id: req.user.id, manga_id: chapter.manga_id },
    });
    const sameChapter = Number(existingHistory?.chapter_id) === Number(chapter.id);
    const existingProgress = Number(existingHistory?.progress_percent || 0);
    const nextProgress = progressPercent !== null
      ? sameChapter ? Math.max(existingProgress, progressPercent) : progressPercent
      : sameChapter ? Number(existingHistory.progress_percent || 0) : 0;
    const nextScrollPosition = scrollPosition !== null
      ? sameChapter && progressPercent !== null && progressPercent < existingProgress
        ? Number(existingHistory.scroll_position || 0)
        : scrollPosition
      : sameChapter ? Number(existingHistory.scroll_position || 0) : 0;

    await ReadingHistory.upsert({
      user_id: req.user.id,
      manga_id: chapter.manga_id,
      chapter_id: chapter.id,
      progress_percent: nextProgress,
      scroll_position: nextScrollPosition,
      chapter_type: chapter.chapter_type || 'image',
      last_read_at: new Date(),
      updated_at: new Date(),
    });

    const history = await ReadingHistory.findOne({
      where: { user_id: req.user.id, manga_id: chapter.manga_id },
      include: [
        {
          model: Manga,
          attributes: ['id', 'title', 'slug', 'author', 'status', 'cover_image', 'view_count'],
        },
        {
          model: Chapter,
          attributes: ['id', 'chapter_number', 'slug', 'title', 'chapter_type', 'view_count', 'created_at'],
        },
      ],
    });

    res.status(201).json(history);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const deleteReadingHistory = async (req, res) => {
  try {
    const deleted = await ReadingHistory.destroy({
      where: { user_id: req.user.id, manga_id: req.params.mangaId },
    });

    if (!deleted) return res.status(404).json({ message: 'Không tìm thấy lịch sử đọc' });
    res.json({ message: 'Đã xóa lịch sử đọc' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const clearReadingHistory = async (req, res) => {
  try {
    await ReadingHistory.destroy({ where: { user_id: req.user.id } });
    res.json({ message: 'Đã xóa tất cả lịch sử đọc' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

const getCategories = async (req, res) => {
  try {
    const categories = await Category.findAll({ order: [['name', 'ASC']] });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

module.exports = {
  getHeroSlides,
  getMangas,
  searchMangas,
  getMangaById,
  getChapterById,
  increaseMangaView,
  increaseChapterView,
  getCommentsByManga,
  getCommentsByChapter,
  createComment,
  updateComment,
  deleteComment,
  setCommentReaction,
  deleteCommentReaction,
  reportComment,
  getActiveCommentStickers,
  getFavorites,
  getFavoriteStatus,
  addFavorite,
  deleteFavorite,
  clearFavorites,
  getReadingHistory,
  getReadingHistoryByManga,
  saveReadingHistory,
  deleteReadingHistory,
  clearReadingHistory,
  getMangaRating,
  setMangaRating,
  getCategories,
};
