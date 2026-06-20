export const emptyMangaForm = {
  title: '',
  alternative_names: '',
  author: '',
  status: 'ongoing',
  description: '',
  cover_image: '',
  banner_image: '',
  categoryIds: [],
};

export const emptyHeroForm = {
  manga_id: '',
  title: '',
  subtitle: '',
  image_url: '',
  sort_order: 0,
  is_active: true,
};

export const emptyChapterForm = {
  manga_id: '',
  chapter_number: '',
  title: '',
  chapter_type: 'image',
  content: '',
};

export const emptyCategoryForm = {
  name: '',
  slug: '',
};

export const ADMIN_PAGE_SIZE = 8;
