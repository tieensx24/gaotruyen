import React from 'react';
import { useAdminPageState } from './useAdminPageState.js';
import { AdminAlert, AdminHeader, AdminLayout, AdminSidebar } from './components/index.js';
import {
  CategoryTab,
  ChapterTab,
  CommentTab,
  HeroTab,
  MangaTab,
  OverviewTab,
  UserTab,
} from './tabs/index.js';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error('[AdminErrorBoundary]', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem', color: '#e53e3e', background: '#fff5f5', borderRadius: 8, margin: '1rem' }}>
          <strong>Lỗi render tab:</strong> {this.state.error?.message || 'Không xác định'}
          <br />
          <small style={{ color: '#666' }}>{this.state.error?.stack?.split('\n')[1]}</small>
          <br />
          <button
            style={{ marginTop: '1rem', padding: '0.5rem 1rem', cursor: 'pointer' }}
            onClick={() => this.setState({ hasError: false, error: null })}
          >
            Thử lại
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function Admin({ onGoHome, onGoAuth, onLogout, theme, onToggleTheme }) {
  const {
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
    setEditingChapterId,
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
    user,
    isAdminRole,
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
  } = useAdminPageState({ onGoAuth, onLogout });

  return (
    <AdminLayout
      sidebar={(
        <AdminSidebar
          activeTab={activeTab}
          isAdminRole={isAdminRole}
          adminRoleLabel={adminRoleLabel}
          onSetActiveTab={setActiveTab}
          onGoHome={onGoHome}
          onLogout={handleLogout}
        />
      )}
      header={<AdminHeader adminHeaderLabel={adminHeaderLabel} pageTitle={pageTitle} user={user} theme={theme} onToggleTheme={onToggleTheme} />}
      alert={(
        <AdminAlert
          notice={notice}
          error={error}
          onClose={() => { setNotice(''); setError(''); }}
        />
      )}
      loading={loading}
    >
      {activeTab === 'overview' && (
        <ErrorBoundary key="overview">
          <OverviewTab
            stats={stats}
            viewSummary={viewSummary}
            viewStats={viewStats}
            maxDailyViews={maxDailyViews}
            topViewedMangas={topViewedMangas}
            topViewedChapters={topViewedChapters}
            topGrowthMangas={topGrowthMangas}
            dashboard={dashboard}
            formatNumber={formatNumber}
            getRoleLabel={getRoleLabel}
          />
        </ErrorBoundary>
      )}
      {activeTab === 'mangas' && (
        <ErrorBoundary key="mangas">
          <MangaTab
            editingMangaId={editingMangaId}
            mangaForm={mangaForm}
            setMangaForm={setMangaForm}
            saveManga={saveManga}
            categories={categories}
            coverFile={coverFile}
            coverInputKey={coverInputKey}
            setCoverFile={setCoverFile}
            toggleCategory={toggleCategory}
            saving={saving}
            resetMangaForm={resetMangaForm}
            loadAdminData={loadAdminData}
            mangaSearch={mangaSearch}
            setMangaSearch={setMangaSearch}
            setMangaPage={setMangaPage}
            mangaStatusFilter={mangaStatusFilter}
            setMangaStatusFilter={setMangaStatusFilter}
            mangaCategoryFilter={mangaCategoryFilter}
            setMangaCategoryFilter={setMangaCategoryFilter}
            mangaSort={mangaSort}
            setMangaSort={setMangaSort}
            mangaPaginationInfo={mangaPaginationInfo}
            mangaPagination={mangaPagination}
            startEditManga={startEditManga}
            deleteManga={deleteManga}
          />
        </ErrorBoundary>
      )}
      {activeTab === 'hero' && (
        <ErrorBoundary key="hero">
          <HeroTab
            editingHeroSlideId={editingHeroSlideId}
            heroForm={heroForm}
            setHeroForm={setHeroForm}
            saveHeroSlide={saveHeroSlide}
            heroMangaOptions={heroMangaOptions}
            heroImageFile={heroImageFile}
            heroImageInputKey={heroImageInputKey}
            setHeroImageFile={setHeroImageFile}
            saving={saving}
            resetHeroForm={resetHeroForm}
            reloadHeroSlides={async () => setHeroSlides(await adminFetch('/admin/hero-slides'))}
            heroSlides={heroSlides}
            startEditHeroSlide={startEditHeroSlide}
            toggleHeroSlideStatus={toggleHeroSlideStatus}
            deleteHeroSlide={deleteHeroSlide}
          />
        </ErrorBoundary>
      )}
      {activeTab === 'categories' && (
        <ErrorBoundary key="categories">
          <CategoryTab
            editingCategoryId={editingCategoryId}
            categoryForm={categoryForm}
            setCategoryForm={setCategoryForm}
            saveCategory={saveCategory}
            makeSlug={makeSlug}
            saving={saving}
            resetCategoryForm={resetCategoryForm}
            loadAdminData={loadAdminData}
            categories={categories}
            startEditCategory={startEditCategory}
            deleteCategory={deleteCategory}
          />
        </ErrorBoundary>
      )}
      {activeTab === 'chapters' && (
        <ErrorBoundary key="chapters">
          <ChapterTab
            editingChapterId={editingChapterId}
            chapterForm={chapterForm}
            setChapterForm={setChapterForm}
            saveChapter={saveChapter}
            selectedMangaId={selectedMangaId}
            setSelectedMangaId={setSelectedMangaId}
            setEditingChapterId={setEditingChapterId}
            setChapterPage={setChapterPage}
            mangas={mangas}
            saving={saving}
            resetChapterForm={resetChapterForm}
            uploadChapterImages={uploadChapterImages}
            uploadChapterId={uploadChapterId}
            setUploadChapterId={setUploadChapterId}
            chapters={chapters}
            chapterImageFiles={chapterImageFiles}
            setChapterImageFiles={setChapterImageFiles}
            uploading={uploading}
            chapterTextFile={chapterTextFile}
            chapterTextInputKey={chapterTextInputKey}
            setChapterTextFile={setChapterTextFile}
            uploadChapterText={uploadChapterText}
            chapterSearch={chapterSearch}
            setChapterSearch={setChapterSearch}
            chapterTypeFilter={chapterTypeFilter}
            setChapterTypeFilter={setChapterTypeFilter}
            chapterSort={chapterSort}
            setChapterSort={setChapterSort}
            chapterPaginationInfo={chapterPaginationInfo}
            startEditChapter={startEditChapter}
            deleteChapter={deleteChapter}
            formatDate={formatDate}
          />
        </ErrorBoundary>
      )}
      {activeTab === 'comments' && (
        <ErrorBoundary key="comments">
          <CommentTab
            uploadSticker={uploadSticker}
            stickerName={stickerName}
            setStickerName={setStickerName}
            stickerFiles={stickerFiles}
            stickerInputKey={stickerInputKey}
            setStickerFiles={setStickerFiles}
            uploading={uploading}
            commentStickers={commentStickers}
            updateStickerStatus={updateStickerStatus}
            deleteSticker={deleteSticker}
            loadCommentAdminData={loadCommentAdminData}
            commentSearch={commentSearch}
            setCommentSearch={setCommentSearch}
            setCommentPage={setCommentPage}
            commentMangaFilter={commentMangaFilter}
            setCommentMangaFilter={setCommentMangaFilter}
            mangas={mangas}
            commentUserFilter={commentUserFilter}
            setCommentUserFilter={setCommentUserFilter}
            filteredComments={filteredComments}
            latestComments={latestComments}
            commentPagination={commentPagination}
            editingCommentId={editingCommentId}
            editingCommentContent={editingCommentContent}
            setEditingCommentContent={setEditingCommentContent}
            saving={saving}
            saveAdminComment={saveAdminComment}
            cancelEditComment={cancelEditComment}
            formatDateTime={formatDateTime}
            updateAdminCommentStatus={updateAdminCommentStatus}
            deleteAdminComment={deleteAdminComment}
            commentReportStatusFilter={commentReportStatusFilter}
            setCommentReportStatusFilter={setCommentReportStatusFilter}
            commentReports={commentReports}
            updateCommentReportStatus={updateCommentReportStatus}
          />
        </ErrorBoundary>
      )}
      {activeTab === 'users' && (
        <ErrorBoundary key="users">
          <UserTab
            userSearch={userSearch}
            setUserSearch={setUserSearch}
            setUserPage={setUserPage}
            userRoleFilter={userRoleFilter}
            setUserRoleFilter={setUserRoleFilter}
            filteredUsers={filteredUsers}
            users={users}
            userPagination={userPagination}
            getRoleLabel={getRoleLabel}
            formatDate={formatDate}
            updateUserRole={updateUserRole}
            user={user}
            deleteUser={deleteUser}
          />
        </ErrorBoundary>
      )}
    </AdminLayout>
  );
}
