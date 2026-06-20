import { useEffect, useMemo, useState } from 'react';
import { adminFetch } from './admin.api.js';
import { ADMIN_PAGE_SIZE, emptyCategoryForm, emptyChapterForm, emptyHeroForm, emptyMangaForm } from './admin.constants.js';
import {
  formatDate,
  formatDateTime,
  formatNumber,
  getMessage,
  getRoleLabel,
  makeSlug,
  normalizeSearch,
  normalizePaginatedResponse,
  paginate,
} from './admin.utils.js';

export function useAdminPageState({ onGoAuth, onLogout }) {  const [activeTab, setActiveTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [mangas, setMangas] = useState([]);
  const [heroMangaOptions, setHeroMangaOptions] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [latestComments, setLatestComments] = useState([]);
  const [commentReports, setCommentReports] = useState([]);
  const [commentStickers, setCommentStickers] = useState([]);
  const [heroSlides, setHeroSlides] = useState([]);
  const [selectedMangaId, setSelectedMangaId] = useState('');
  const [mangaForm, setMangaForm] = useState(emptyMangaForm);
  const [heroForm, setHeroForm] = useState(emptyHeroForm);
  const [chapterForm, setChapterForm] = useState(emptyChapterForm);
  const [categoryForm, setCategoryForm] = useState(emptyCategoryForm);
  const [coverFile, setCoverFile] = useState(null);
  const [coverInputKey, setCoverInputKey] = useState(0);
  const [heroImageFile, setHeroImageFile] = useState(null);
  const [heroImageInputKey, setHeroImageInputKey] = useState(0);
  const [editingMangaId, setEditingMangaId] = useState(null);
  const [editingHeroSlideId, setEditingHeroSlideId] = useState(null);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editingChapterId, setEditingChapterId] = useState(null);
  const [uploadChapterId, setUploadChapterId] = useState('');
  const [chapterImageFiles, setChapterImageFiles] = useState([]);
  const [chapterTextFile, setChapterTextFile] = useState(null);
  const [chapterTextInputKey, setChapterTextInputKey] = useState(0);
  const [stickerFiles, setStickerFiles] = useState([]);
  const [stickerName, setStickerName] = useState('');
  const [stickerInputKey, setStickerInputKey] = useState(0);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentContent, setEditingCommentContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [mangaSearch, setMangaSearch] = useState('');
  const [mangaStatusFilter, setMangaStatusFilter] = useState('all');
  const [mangaCategoryFilter, setMangaCategoryFilter] = useState('all');
  const [mangaPage, setMangaPage] = useState(1);
  const [mangaSort, setMangaSort] = useState('newest');
  const [mangaPaginationInfo, setMangaPaginationInfo] = useState({
    page: 1,
    limit: ADMIN_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  });
  const [chapterSearch, setChapterSearch] = useState('');
  const [chapterTypeFilter, setChapterTypeFilter] = useState('all');
  const [chapterSort, setChapterSort] = useState('number_asc');
  const [chapterPage, setChapterPage] = useState(1);
  const [chapterPaginationInfo, setChapterPaginationInfo] = useState({
    page: 1,
    limit: ADMIN_PAGE_SIZE,
    totalItems: 0,
    totalPages: 1,
  });
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userPage, setUserPage] = useState(1);
  const [commentSearch, setCommentSearch] = useState('');
  const [commentMangaFilter, setCommentMangaFilter] = useState('all');
  const [commentUserFilter, setCommentUserFilter] = useState('');
  const [commentPage, setCommentPage] = useState(1);
  const [commentReportStatusFilter, setCommentReportStatusFilter] = useState('pending');

  const token = localStorage.getItem('doctruyen_token');
  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('doctruyen_user') || 'null');
    } catch {
      return null;
    }
  }, []);
  const isAdminRole = Number(user?.role_id) === 1;
  const isUploaderRole = Number(user?.role_id) === 3;

  function getMangaListPath(page = mangaPage) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(ADMIN_PAGE_SIZE),
      sort: mangaSort,
    });
    if (mangaSearch.trim()) params.set('search', mangaSearch.trim());
    if (mangaStatusFilter !== 'all') params.set('status', mangaStatusFilter);
    if (mangaCategoryFilter !== 'all') params.set('categoryId', mangaCategoryFilter);
    return `/admin/mangas?${params.toString()}`;
  }

  function getChapterListPath(mangaId, page = chapterPage) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(ADMIN_PAGE_SIZE),
      sort: chapterSort,
    });
    if (chapterSearch.trim()) params.set('search', chapterSearch.trim());
    if (chapterTypeFilter !== 'all') params.set('chapterType', chapterTypeFilter);
    return `/admin/mangas/${mangaId}/chapters?${params.toString()}`;
  }


  async function loadAdminData() {
    setLoading(true);
    setError('');
    try {
      if (isAdminRole) {
        const [dashboardData, mangaData, userData, categoryData, commentData, stickerData, reportData, heroData, heroMangaData] = await Promise.all([
          adminFetch('/admin/dashboard'),
          adminFetch(getMangaListPath()),
          adminFetch('/admin/users'),
          adminFetch('/admin/categories'),
          adminFetch('/admin/comments/latest?limit=200'),
          adminFetch('/admin/comment-stickers'),
          adminFetch('/admin/comment-reports?limit=100'),
          adminFetch('/admin/hero-slides'),
          adminFetch('/admin/mangas?limit=100&sort=title_asc'),
        ]);

        setDashboard(dashboardData);
        const mangaResult = normalizePaginatedResponse(mangaData);
        setMangas(mangaResult.items);
        setMangaPaginationInfo(mangaResult.pagination);
        setUsers(userData);
        setCategories(categoryData);
        setLatestComments(commentData);
        setCommentStickers(stickerData);
        setCommentReports(reportData);
        setHeroSlides(heroData);
        setHeroMangaOptions(normalizePaginatedResponse(heroMangaData).items);
        if (!selectedMangaId && mangaResult.items[0]) {
          setSelectedMangaId(String(mangaResult.items[0].id));
          setChapterForm(form => ({ ...form, manga_id: String(mangaResult.items[0].id) }));
        }
      } else {
        const [mangaData, categoryData] = await Promise.all([
          adminFetch(getMangaListPath()),
          adminFetch('/admin/categories'),
        ]);

        const mangaResult = normalizePaginatedResponse(mangaData);
        setDashboard(null);
        setMangas(mangaResult.items);
        setMangaPaginationInfo(mangaResult.pagination);
        setUsers([]);
        setCategories(categoryData);
        setLatestComments([]);
        setCommentStickers([]);
        setCommentReports([]);
        setHeroSlides([]);
        setHeroMangaOptions(mangaResult.items);
        if (!selectedMangaId && mangaResult.items[0]) {
          setSelectedMangaId(String(mangaResult.items[0].id));
          setChapterForm(form => ({ ...form, manga_id: String(mangaResult.items[0].id) }));
        }
      }
    } catch (err) {
      setError(getMessage(err, 'Không tải được dữ liệu admin'));
      if (err.message.includes('token') || err.message.includes('quyen') || err.message.includes('admin')) {
        setTimeout(() => onGoAuth?.(), 700);
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadChapters(mangaId) {
    if (!mangaId) {
      setChapters([]);
      setChapterPaginationInfo({
        page: 1,
        limit: ADMIN_PAGE_SIZE,
        totalItems: 0,
        totalPages: 1,
      });
      return;
    }

    try {
      const data = await adminFetch(getChapterListPath(mangaId));
      const chapterResult = normalizePaginatedResponse(data);
      setChapters(chapterResult.items);
      setChapterPaginationInfo(chapterResult.pagination);
    } catch (err) {
      setError(getMessage(err, 'Không tải được chương'));
    }
  }

  async function loadMangaPage(page = mangaPage) {
    try {
      const data = await adminFetch(getMangaListPath(page));
      const mangaResult = normalizePaginatedResponse(data);
      setMangas(mangaResult.items);
      setMangaPaginationInfo(mangaResult.pagination);
      if (!selectedMangaId && mangaResult.items[0]) {
        setSelectedMangaId(String(mangaResult.items[0].id));
        setChapterForm(form => ({ ...form, manga_id: String(mangaResult.items[0].id) }));
      }
    } catch (err) {
      setError(getMessage(err, 'Không tải được danh sách truyện'));
    }
  }

  async function loadCommentAdminData() {
    if (!isAdminRole) return;

    setError('');
    try {
      const [commentData, stickerData, reportData] = await Promise.all([
        adminFetch('/admin/comments/latest?limit=200'),
        adminFetch('/admin/comment-stickers'),
        adminFetch(`/admin/comment-reports?limit=100&status=${commentReportStatusFilter}`),
      ]);
      setLatestComments(commentData);
      setCommentStickers(stickerData);
      setCommentReports(reportData);
    } catch (err) {
      setError(getMessage(err, 'Không tải được dữ liệu bình luận'));
    }
  }

  useEffect(() => {
    loadAdminData();
  }, [isAdminRole]);

  useEffect(() => {
    if (isUploaderRole && !['mangas', 'chapters'].includes(activeTab)) {
      setActiveTab('mangas');
    }
  }, [activeTab, isUploaderRole]);

  useEffect(() => {
    loadChapters(selectedMangaId);
  }, [selectedMangaId, chapterPage, chapterSearch, chapterTypeFilter, chapterSort]);

  useEffect(() => {
    if (activeTab === 'mangas') loadMangaPage();
  }, [activeTab, mangaPage, mangaSearch, mangaStatusFilter, mangaCategoryFilter, mangaSort]);

  useEffect(() => {
    if (activeTab === 'comments') loadCommentAdminData();
  }, [commentReportStatusFilter]);

  function resetMangaForm() {
    setEditingMangaId(null);
    setMangaForm(emptyMangaForm);
    setCoverFile(null);
    setCoverInputKey(key => key + 1);
  }

  function resetHeroForm() {
    setEditingHeroSlideId(null);
    setHeroForm(emptyHeroForm);
    setHeroImageFile(null);
    setHeroImageInputKey(key => key + 1);
  }

  function startEditHeroSlide(slide) {
    setEditingHeroSlideId(slide.id);
    setHeroForm({
      manga_id: String(slide.manga_id || slide.Manga?.id || ''),
      title: slide.title || '',
      subtitle: slide.subtitle || '',
      image_url: slide.image_url || '',
      sort_order: Number(slide.sort_order || 0),
      is_active: Boolean(slide.is_active),
    });
    setHeroImageFile(null);
    setHeroImageInputKey(key => key + 1);
    setActiveTab('hero');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function startEditManga(manga) {
    setEditingMangaId(manga.id);
    setCoverFile(null);
    setCoverInputKey(key => key + 1);
    setMangaForm({
      title: manga.title || '',
      alternative_names: manga.alternative_names || '',
      author: manga.author || '',
      status: manga.status || 'ongoing',
      description: manga.description || '',
      cover_image: manga.cover_image || '',
      banner_image: manga.banner_image || '',
      categoryIds: (manga.Categories || []).map(category => category.id),
    });
    setActiveTab('mangas');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleCategory(categoryId) {
    setMangaForm(form => {
      const exists = form.categoryIds.includes(categoryId);
      return {
        ...form,
        categoryIds: exists
          ? form.categoryIds.filter(id => id !== categoryId)
          : [...form.categoryIds, categoryId],
      };
    });
  }

  function resetCategoryForm() {
    setEditingCategoryId(null);
    setCategoryForm(emptyCategoryForm);
  }

  function startEditCategory(category) {
    setEditingCategoryId(category.id);
    setCategoryForm({
      name: category.name || '',
      slug: category.slug || '',
    });
    setActiveTab('categories');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resetChapterForm() {
    setEditingChapterId(null);
    setChapterTextFile(null);
    setChapterTextInputKey(key => key + 1);
    setChapterForm(form => ({
      ...emptyChapterForm,
      manga_id: form.manga_id || selectedMangaId,
    }));
  }

  function startEditChapter(chapter) {
    setEditingChapterId(chapter.id);
    setChapterForm({
      manga_id: String(chapter.manga_id || selectedMangaId),
      chapter_number: String(chapter.chapter_number || ''),
      title: chapter.title || '',
      chapter_type: chapter.chapter_type || 'image',
      content: chapter.ChapterContent?.content || '',
    });
    setActiveTab('chapters');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveCategory(event) {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');

    try {
      const payload = {
        name: categoryForm.name.trim(),
        slug: categoryForm.slug.trim() || makeSlug(categoryForm.name),
      };

      if (!payload.name) throw new Error('Tên thể loại không được để trống');

      if (editingCategoryId) {
        await adminFetch(`/admin/categories/${editingCategoryId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setNotice('Đã cập nhật thể loại');
      } else {
        await adminFetch('/admin/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setNotice('Đã thêm thể loại mới');
      }

      resetCategoryForm();
      await loadAdminData();
    } catch (err) {
      setError(getMessage(err, 'Lưu thể loại thất bại'));
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(categoryId) {
    const ok = window.confirm('Xóa thể loại này? Thể loại sẽ được gỡ khỏi các truyện liên quan.');
    if (!ok) return;

    setError('');
    setNotice('');
    try {
      await adminFetch(`/admin/categories/${categoryId}`, { method: 'DELETE' });
      setNotice('Đã xóa thể loại');
      if (editingCategoryId === categoryId) resetCategoryForm();
      await loadAdminData();
    } catch (err) {
      setError(getMessage(err, 'Xóa thể loại thất bại'));
    }
  }

  async function saveManga(event) {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');

    try {
      const payload = {
        ...mangaForm,
        title: mangaForm.title.trim(),
        alternative_names: mangaForm.alternative_names.trim(),
        author: mangaForm.author.trim(),
        description: mangaForm.description.trim(),
        cover_image: mangaForm.cover_image.trim() || null,
        banner_image: mangaForm.banner_image.trim() || null,
      };

      if (!payload.title) throw new Error('Tên truyện không được để trống');

      let savedData;
      let savedMangaId = editingMangaId;

      if (editingMangaId) {
        savedData = await adminFetch(`/admin/mangas/${editingMangaId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setNotice('Đã cập nhật truyện');
      } else {
        savedData = await adminFetch('/admin/mangas', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        savedMangaId = savedData?.manga?.id;
        setNotice('Đã thêm truyện mới');
      }

      if (coverFile) {
        if (!savedMangaId) throw new Error('Không xác định được truyện để upload ảnh bìa');

        const formData = new FormData();
        formData.append('cover', coverFile);

        await adminFetch(`/admin/mangas/${savedMangaId}/cover`, {
          method: 'POST',
          data: formData,
        });

        setNotice(editingMangaId ? 'Đã cập nhật truyện và upload ảnh bìa' : 'Đã thêm truyện và upload ảnh bìa');
      }

      resetMangaForm();
      await loadAdminData();
    } catch (err) {
      setError(getMessage(err, 'Lưu truyện thất bại'));
    } finally {
      setSaving(false);
    }
  }

  async function deleteManga(mangaId) {
    const ok = window.confirm('Xóa truyện này? Các chương liên quan cũng sẽ bị xóa.');
    if (!ok) return;

    setError('');
    setNotice('');
    try {
      await adminFetch(`/admin/mangas/${mangaId}`, { method: 'DELETE' });
      setNotice('Đã xóa truyện');
      if (String(mangaId) === selectedMangaId) {
        setSelectedMangaId('');
        setChapters([]);
      }
      await loadAdminData();
    } catch (err) {
      setError(getMessage(err, 'Xóa truyện thất bại'));
    }
  }

  async function saveHeroSlide(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    try {
      if (!heroForm.manga_id) throw new Error('Chọn truyện cần đưa lên hero');
      if (!heroImageFile && !heroForm.image_url.trim()) throw new Error('Chọn ảnh ngang hoặc nhập URL ảnh hero');

      const formData = new FormData();
      formData.append('manga_id', heroForm.manga_id);
      formData.append('title', heroForm.title.trim());
      formData.append('subtitle', heroForm.subtitle.trim());
      formData.append('image_url', heroForm.image_url.trim());
      formData.append('sort_order', String(Number(heroForm.sort_order || 0)));
      formData.append('is_active', String(Boolean(heroForm.is_active)));
      if (heroImageFile) formData.append('image', heroImageFile);

      if (editingHeroSlideId) {
        await adminFetch(`/admin/hero-slides/${editingHeroSlideId}`, {
          method: 'PUT',
          data: formData,
        });
        setNotice('Đã cập nhật hero slide');
      } else {
        await adminFetch('/admin/hero-slides', {
          method: 'POST',
          data: formData,
        });
        setNotice('Đã thêm hero slide');
      }

      resetHeroForm();
      setHeroSlides(await adminFetch('/admin/hero-slides'));
    } catch (err) {
      setError(getMessage(err, 'Lưu hero slide thất bại'));
    } finally {
      setSaving(false);
    }
  }

  async function toggleHeroSlideStatus(slide) {
    setError('');
    setNotice('');

    try {
      const updated = await adminFetch(`/admin/hero-slides/${slide.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !slide.is_active }),
      });
      setHeroSlides(current => current.map(item => Number(item.id) === Number(slide.id) ? updated : item));
      setNotice(updated.is_active ? 'Đã bật hero slide' : 'Đã tắt hero slide');
    } catch (err) {
      setError(getMessage(err, 'Cập nhật trạng thái hero thất bại'));
    }
  }

  async function deleteHeroSlide(slideId) {
    const ok = window.confirm('Xóa hero slide này?');
    if (!ok) return;

    setError('');
    setNotice('');
    try {
      await adminFetch(`/admin/hero-slides/${slideId}`, { method: 'DELETE' });
      setHeroSlides(current => current.filter(item => Number(item.id) !== Number(slideId)));
      if (editingHeroSlideId === slideId) resetHeroForm();
      setNotice('Đã xóa hero slide');
    } catch (err) {
      setError(getMessage(err, 'Xóa hero slide thất bại'));
    }
  }

  async function saveChapter(event) {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');

    try {
      const payload = {
        manga_id: Number(chapterForm.manga_id),
        chapter_number: Number(chapterForm.chapter_number),
        title: chapterForm.title.trim(),
        chapter_type: chapterForm.chapter_type,
        content: chapterForm.chapter_type === 'text' ? chapterForm.content : undefined,
      };

      if (!payload.manga_id || !payload.chapter_number) {
        throw new Error('Chọn truyện và nhập số chương');
      }

      if (editingChapterId) {
        await adminFetch(`/admin/chapters/${editingChapterId}`, {
          method: 'PUT',
          body: JSON.stringify({
            chapter_number: payload.chapter_number,
            title: payload.title,
            chapter_type: payload.chapter_type,
            content: payload.content,
          }),
        });
        setNotice('Đã cập nhật chương');
      } else {
        await adminFetch('/admin/chapters', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setNotice('Đã thêm chương');
      }

      resetChapterForm();
      setSelectedMangaId(String(payload.manga_id));
      await loadChapters(payload.manga_id);
      await loadAdminData();
    } catch (err) {
      setError(getMessage(err, 'Thêm chương thất bại'));
    } finally {
      setSaving(false);
    }
  }

  async function uploadChapterImages(event) {
    event.preventDefault();
    setUploading(true);
    setNotice('');
    setError('');

    try {
      if (!uploadChapterId) throw new Error('Chọn chapter cần upload ảnh');
      if (!chapterImageFiles.length) throw new Error('Chọn ít nhất một ảnh chapter');

      const formData = new FormData();
      chapterImageFiles.forEach(file => formData.append('images', file));

      await adminFetch(`/admin/chapters/${uploadChapterId}/images`, {
        method: 'POST',
        data: formData,
      });

      setNotice('Đã upload ảnh chapter');
      setChapterImageFiles([]);
      await loadChapters(selectedMangaId);
    } catch (err) {
      setError(getMessage(err, 'Upload ảnh chapter thất bại'));
    } finally {
      setUploading(false);
    }
  }

  async function uploadChapterText(event) {
    event.preventDefault();
    setUploading(true);
    setNotice('');
    setError('');

    try {
      if (!uploadChapterId) throw new Error('Chọn chapter cần upload file .txt');
      if (!chapterTextFile) throw new Error('Chọn file .txt chứa nội dung chương');

      const formData = new FormData();
      formData.append('content_file', chapterTextFile);

      await adminFetch(`/admin/chapters/${uploadChapterId}/content`, {
        method: 'POST',
        data: formData,
      });

      setNotice('Đã upload nội dung truyện chữ');
      setChapterTextFile(null);
      setChapterTextInputKey(key => key + 1);
      await loadChapters(selectedMangaId);
      await loadAdminData();
    } catch (err) {
      setError(getMessage(err, 'Upload file .txt thất bại'));
    } finally {
      setUploading(false);
    }
  }

  async function uploadSticker(event) {
    event.preventDefault();
    setUploading(true);
    setNotice('');
    setError('');

    try {
      if (!stickerFiles.length) throw new Error('Chọn ít nhất một ảnh sticker cần upload');

      const formData = new FormData();
      stickerFiles.forEach(file => formData.append('stickers', file));
      if (stickerFiles.length === 1 && stickerName.trim()) formData.append('name', stickerName.trim());
      formData.append('status', 'active');
      formData.append('type', 'sticker');

      await adminFetch('/admin/comment-stickers', {
        method: 'POST',
        data: formData,
      });

      setNotice(stickerFiles.length > 1 ? 'Đã upload nhiều sticker' : 'Đã upload sticker');
      setStickerFiles([]);
      setStickerName('');
      setStickerInputKey(key => key + 1);
      await loadCommentAdminData();
    } catch (err) {
      setError(getMessage(err, 'Upload sticker thất bại'));
    } finally {
      setUploading(false);
    }
  }

  function startEditComment(comment) {
    updateAdminCommentStatus(comment.id, 'hidden');
  }

  function cancelEditComment() {
    setEditingCommentId(null);
    setEditingCommentContent('');
  }

  async function saveAdminComment(comment) {
    setSaving(true);
    setNotice('');
    setError('');

    try {
      const content = editingCommentContent.trim();
      const stickerId = content ? null : comment.sticker_id || comment.Sticker?.id || null;
      if (!content && !stickerId) throw new Error('Bình luận cần có nội dung hoặc sticker');

      await adminFetch(`/admin/comments/${comment.id}`, {
        method: 'PUT',
        body: JSON.stringify({ content: content || null, stickerId }),
      });

      setNotice('Đã cập nhật bình luận');
      cancelEditComment();
      await loadCommentAdminData();
    } catch (err) {
      setError(getMessage(err, 'Cập nhật bình luận thất bại'));
    } finally {
      setSaving(false);
    }
  }

  async function deleteAdminComment(commentId) {
    const ok = window.confirm('Xóa bình luận này? Các phản hồi liên quan cũng có thể bị xóa theo cấu hình database.');
    if (!ok) return;

    setNotice('');
    setError('');

    try {
      await adminFetch(`/admin/comments/${commentId}`, { method: 'DELETE' });
      setNotice('Đã xóa bình luận');
      if (editingCommentId === commentId) cancelEditComment();
      await loadCommentAdminData();
      await loadAdminData();
    } catch (err) {
      setError(getMessage(err, 'Xóa bình luận thất bại'));
    }
  }

  async function updateAdminCommentStatus(commentId, status) {
    setNotice('');
    setError('');

    try {
      await adminFetch(`/admin/comments/${commentId}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      setNotice(status === 'visible' ? 'Đã hiện bình luận' : status === 'hidden' ? 'Đã ẩn bình luận' : 'Đã xóa mềm bình luận');
      if (editingCommentId === commentId) cancelEditComment();
      await loadCommentAdminData();
      await loadAdminData();
    } catch (err) {
      setError(getMessage(err, 'Cập nhật trạng thái bình luận thất bại'));
    }
  }

  async function updateCommentReportStatus(reportId, status) {
    setNotice('');
    setError('');

    try {
      await adminFetch(`/admin/comment-reports/${reportId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setNotice(status === 'resolved' ? 'Đã xử lý báo cáo' : 'Đã cập nhật báo cáo');
      await loadCommentAdminData();
    } catch (err) {
      setError(getMessage(err, 'Cập nhật báo cáo thất bại'));
    }
  }

  async function updateStickerStatus(sticker, status) {
    setNotice('');
    setError('');

    try {
      await adminFetch(`/admin/comment-stickers/${sticker.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: sticker.name, type: sticker.type || 'sticker', status }),
      });
      setNotice(status === 'active' ? 'Đã bật sticker' : 'Đã tắt sticker');
      await loadCommentAdminData();
    } catch (err) {
      setError(getMessage(err, 'Cập nhật sticker thất bại'));
    }
  }

  async function deleteSticker(stickerId) {
    const ok = window.confirm('Xóa sticker này? Sticker sẽ bị gỡ khỏi các bình luận đã dùng.');
    if (!ok) return;

    setNotice('');
    setError('');

    try {
      await adminFetch(`/admin/comment-stickers/${stickerId}`, { method: 'DELETE' });
      setNotice('Đã xóa sticker');
      await loadCommentAdminData();
    } catch (err) {
      setError(getMessage(err, 'Xóa sticker thất bại'));
    }
  }

  async function deleteChapter(chapterId) {
    const ok = window.confirm('Xóa chương này?');
    if (!ok) return;

    try {
      await adminFetch(`/admin/chapters/${chapterId}`, { method: 'DELETE' });
      setNotice('Đã xóa chương');
      if (editingChapterId === chapterId) resetChapterForm();
      if (String(uploadChapterId) === String(chapterId)) setUploadChapterId('');
      await loadChapters(selectedMangaId);
      await loadAdminData();
    } catch (err) {
      setError(getMessage(err, 'Xóa chương thất bại'));
    }
  }

  async function updateUserRole(userId, roleId) {
    setError('');
    setNotice('');
    try {
      await adminFetch(`/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role_id: roleId }),
      });
      setNotice('Đã cập nhật quyền người dùng');
      await loadAdminData();
    } catch (err) {
      setError(getMessage(err, 'Cập nhật quyền thất bại'));
    }
  }

  async function deleteUser(userId) {
    const ok = window.confirm('Xóa người dùng này? Dữ liệu liên quan của user cũng có thể bị xóa theo cấu hình database.');
    if (!ok) return;

    setError('');
    setNotice('');
    try {
      await adminFetch(`/admin/users/${userId}`, { method: 'DELETE' });
      setNotice('Đã xóa người dùng');
      await loadAdminData();
    } catch (err) {
      setError(getMessage(err, 'Xóa người dùng thất bại'));
    }
  }

  function handleLogout() {
    localStorage.removeItem('doctruyen_token');
    localStorage.removeItem('doctruyen_user');
    onLogout?.();
  }

  const stats = dashboard?.stats || {};
  const viewStats = dashboard?.viewStats || [];
  const viewSummary = dashboard?.viewSummary || {};
  const topViewedMangas = dashboard?.topViewedMangas || [];
  const topViewedChapters = dashboard?.topViewedChapters || [];
  const topGrowthMangas = dashboard?.topGrowthMangas || [];
  const maxDailyViews = Math.max(...viewStats.map(item => item.total || 0), 1);
  const mangaPagination = {
    items: mangas,
    page: mangaPaginationInfo.page,
    totalPages: mangaPaginationInfo.totalPages,
  };

  const filteredUsers = useMemo(() => {
    const keyword = normalizeSearch(userSearch);
    return users.filter(item => {
      const text = normalizeSearch(`${item.username || ''} ${item.email || ''}`);
      const matchesKeyword = !keyword || text.includes(keyword);
      const matchesRole = userRoleFilter === 'all' || String(item.role_id) === userRoleFilter;
      return matchesKeyword && matchesRole;
    });
  }, [users, userSearch, userRoleFilter]);
  const userPagination = paginate(filteredUsers, userPage);

  const filteredComments = useMemo(() => {
    const keyword = normalizeSearch(commentSearch);
    const userKeyword = normalizeSearch(commentUserFilter);
    return latestComments.filter(comment => {
      const text = normalizeSearch([
        comment.content,
        comment.Sticker?.name,
        comment.User?.username,
        comment.User?.email,
        comment.Manga?.title,
        comment.Chapter?.title,
        comment.Chapter?.chapter_number,
      ].filter(Boolean).join(' '));
      const userText = normalizeSearch(`${comment.User?.username || ''} ${comment.User?.email || ''}`);
      const matchesKeyword = !keyword || text.includes(keyword);
      const matchesUser = !userKeyword || userText.includes(userKeyword);
      const matchesManga = commentMangaFilter === 'all' || String(comment.Manga?.id) === String(commentMangaFilter);
      return matchesKeyword && matchesUser && matchesManga;
    });
  }, [latestComments, commentSearch, commentUserFilter, commentMangaFilter]);
  const commentPagination = paginate(filteredComments, commentPage);
  const pageTitle = {
    overview: 'Tổng quan',
    mangas: 'Quản lý truyện',
    hero: 'Quản lý Hero/Banner',
    categories: 'Quản lý thể loại',
    chapters: 'Quản lý chương',
    comments: 'Quản lý bình luận',
    users: 'Quản lý người dùng',
  }[activeTab] || 'Quản trị';
  const adminHeaderLabel = isAdminRole ? 'Quản trị hệ thống' : 'Quản lý tác phẩm';
  const adminRoleLabel = isAdminRole ? 'Admin' : 'Người đăng truyện';
  return {
    activeTab,
    setActiveTab,
    dashboard,
    mangas,
    heroMangaOptions,
    users,
    categories,
    chapters,
    latestComments,
    commentReports,
    commentStickers,
    heroSlides,
    selectedMangaId,
    setSelectedMangaId,
    mangaForm,
    setMangaForm,
    heroForm,
    setHeroForm,
    chapterForm,
    setChapterForm,
    categoryForm,
    setCategoryForm,
    coverFile,
    setCoverFile,
    coverInputKey,
    heroImageFile,
    setHeroImageFile,
    heroImageInputKey,
    editingMangaId,
    editingHeroSlideId,
    editingCategoryId,
    editingChapterId,
    uploadChapterId,
    setUploadChapterId,
    chapterImageFiles,
    setChapterImageFiles,
    chapterTextFile,
    setChapterTextFile,
    chapterTextInputKey,
    stickerFiles,
    setStickerFiles,
    stickerName,
    setStickerName,
    stickerInputKey,
    editingCommentId,
    editingCommentContent,
    setEditingCommentContent,
    loading,
    saving,
    uploading,
    notice,
    setNotice,
    error,
    setError,
    mangaSearch,
    setMangaSearch,
    mangaStatusFilter,
    setMangaStatusFilter,
    mangaCategoryFilter,
    setMangaCategoryFilter,
    mangaPage,
    setMangaPage,
    mangaSort,
    setMangaSort,
    mangaPaginationInfo,
    chapterSearch,
    setChapterSearch,
    chapterTypeFilter,
    setChapterTypeFilter,
    chapterSort,
    setChapterSort,
    chapterPage,
    setChapterPage,
    chapterPaginationInfo,
    userSearch,
    setUserSearch,
    userRoleFilter,
    setUserRoleFilter,
    userPage,
    setUserPage,
    commentSearch,
    setCommentSearch,
    commentMangaFilter,
    setCommentMangaFilter,
    commentUserFilter,
    setCommentUserFilter,
    commentPage,
    setCommentPage,
    commentReportStatusFilter,
    setCommentReportStatusFilter,
    token,
    user,
    isAdminRole,
    isUploaderRole,
    loadAdminData,
    loadCommentAdminData,
    resetMangaForm,
    resetHeroForm,
    startEditHeroSlide,
    startEditManga,
    toggleCategory,
    resetCategoryForm,
    startEditCategory,
    resetChapterForm,
    startEditChapter,
    saveCategory,
    deleteCategory,
    saveManga,
    deleteManga,
    saveHeroSlide,
    toggleHeroSlideStatus,
    deleteHeroSlide,
    saveChapter,
    uploadChapterImages,
    uploadChapterText,
    uploadSticker,
    startEditComment,
    cancelEditComment,
    saveAdminComment,
    deleteAdminComment,
    updateAdminCommentStatus,
    updateCommentReportStatus,
    updateStickerStatus,
    deleteSticker,
    deleteChapter,
    updateUserRole,
    deleteUser,
    handleLogout,
    stats,
    viewStats,
    viewSummary,
    topViewedMangas,
    topViewedChapters,
    topGrowthMangas,
    maxDailyViews,
    mangaPagination,
    filteredUsers,
    userPagination,
    filteredComments,
    commentPagination,
    pageTitle,
    adminHeaderLabel,
    adminRoleLabel,
    formatDate,
    formatDateTime,
    formatNumber,
    getRoleLabel,
    makeSlug,
  };
}
