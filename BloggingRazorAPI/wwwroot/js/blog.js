// API Base URL
const API_BASE_URL = '/posts';

// Global variables
let currentEditingId = null;
let allPosts = [];
let postModal = null;
let viewPostModal = null;

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function () {
    // Initialize Bootstrap modals
    postModal = new bootstrap.Modal(document.getElementById('postModal'));
    viewPostModal = new bootstrap.Modal(document.getElementById('viewPostModal'));

    // Load all posts
    loadPosts();

    // Add enter key listener for search
    document.getElementById('searchInput').addEventListener('keypress', function (e) {
        if (e.key === 'Enter') {
            searchPosts();
        }
    });
});

// Load all posts
async function loadPosts(searchTerm = '') {
    showLoading(true);
    try {
        let url = API_BASE_URL;
        if (searchTerm) {
            url += `?term=${encodeURIComponent(searchTerm)}`;
        }

        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to load posts');

        allPosts = await response.json();
        displayPosts(allPosts);
        updateCategoryFilter(allPosts);
    } catch (error) {
        console.error('Error loading posts:', error);
        showNotification('Failed to load posts', 'error');
    } finally {
        showLoading(false);
    }
}

// Display posts in grid
function displayPosts(posts) {
    const container = document.getElementById('postsContainer');
    const emptyState = document.getElementById('emptyState');

    if (!posts || posts.length === 0) {
        container.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';
    container.innerHTML = posts.map(post => createPostCard(post)).join('');
}

// Create HTML for a post card
function createPostCard(post) {
    const date = new Date(post.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });

    const tags = post.tags && post.tags.length > 0
        ? post.tags.map(tag => `<span class="badge bg-secondary me-1">${escapeHtml(tag)}</span>`).join('')
        : '';

    const contentPreview = post.content.length > 150
        ? escapeHtml(post.content.substring(0, 150)) + '...'
        : escapeHtml(post.content);

    return `
        <div class="post-card" data-post-id="${post.id}">
            <div class="post-card-header">
                <h3 class="post-title">${escapeHtml(post.title)}</h3>
                <div class="post-actions">
                    <button class="btn btn-sm btn-outline-primary" onclick="viewPost(${post.id})" title="View">
                        <i class="bi bi-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-warning" onclick="editPost(${post.id})" title="Edit">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deletePost(${post.id})" title="Delete">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
            <div class="post-meta">
                <span class="badge bg-primary">${escapeHtml(post.category)}</span>
                <span class="text-muted ms-2"><i class="bi bi-calendar"></i> ${date}</span>
            </div>
            ${tags ? `<div class="post-tags mt-2">${tags}</div>` : ''}
            <p class="post-preview mt-3">${contentPreview}</p>
            <button class="btn btn-link p-0" onclick="viewPost(${post.id})">Read more ?</button>
        </div>
    `;
}

// Show create modal
function showCreateModal() {
    currentEditingId = null;
    document.getElementById('modalTitle').textContent = 'Create New Post';
    document.getElementById('saveButtonText').textContent = 'Save Post';
    document.getElementById('postForm').reset();
    document.getElementById('postForm').classList.remove('was-validated');
    document.getElementById('postId').value = '';
    postModal.show();
}

// View post details
async function viewPost(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/${id}`);
        if (!response.ok) throw new Error('Failed to load post');

        const post = await response.json();
        
        document.getElementById('viewPostTitle').textContent = post.title;
        document.getElementById('viewPostCategory').textContent = post.category;
        
        const date = new Date(post.createdAt).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        document.getElementById('viewPostDate').textContent = date;

        // Display tags
        const tagsHtml = post.tags && post.tags.length > 0
            ? post.tags.map(tag => `<span class="badge bg-secondary me-1">${escapeHtml(tag)}</span>`).join('')
            : '<span class="text-muted">No tags</span>';
        document.getElementById('viewPostTags').innerHTML = tagsHtml;

        // Display content (preserve line breaks)
        document.getElementById('viewPostContent').innerHTML = escapeHtml(post.content).replace(/\n/g, '<br>');

        currentEditingId = id;
        viewPostModal.show();
    } catch (error) {
        console.error('Error viewing post:', error);
        showNotification('Failed to load post details', 'error');
    }
}

// Edit from view modal
function editFromView() {
    viewPostModal.hide();
    setTimeout(() => editPost(currentEditingId), 300);
}

// Edit post
async function editPost(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/${id}`);
        if (!response.ok) throw new Error('Failed to load post');

        const post = await response.json();
        
        currentEditingId = id;
        document.getElementById('modalTitle').textContent = 'Edit Post';
        document.getElementById('saveButtonText').textContent = 'Update Post';
        document.getElementById('postId').value = post.id;
        document.getElementById('postTitle').value = post.title;
        document.getElementById('postCategory').value = post.category;
        document.getElementById('postTags').value = post.tags ? post.tags.join(', ') : '';
        document.getElementById('postContent').value = post.content;
        
        postModal.show();
    } catch (error) {
        console.error('Error loading post for edit:', error);
        showNotification('Failed to load post', 'error');
    }
}

// Save post (create or update)
async function savePost() {
    const form = document.getElementById('postForm');
    
    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }

    const postData = {
        title: document.getElementById('postTitle').value,
        category: document.getElementById('postCategory').value,
        content: document.getElementById('postContent').value,
        tags: document.getElementById('postTags').value
            .split(',')
            .map(tag => tag.trim())
            .filter(tag => tag.length > 0)
    };

    const saveButton = document.getElementById('saveButtonText');
    const originalText = saveButton.textContent;
    saveButton.textContent = 'Saving...';

    try {
        let response;
        if (currentEditingId) {
            // Update existing post
            response = await fetch(`${API_BASE_URL}/${currentEditingId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(postData)
            });
        } else {
            // Create new post
            response = await fetch(API_BASE_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(postData)
            });
        }

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || 'Failed to save post');
        }

        showNotification(
            currentEditingId ? 'Post updated successfully!' : 'Post created successfully!',
            'success'
        );
        
        postModal.hide();
        loadPosts();
        form.reset();
        form.classList.remove('was-validated');
    } catch (error) {
        console.error('Error saving post:', error);
        showNotification(error.message || 'Failed to save post', 'error');
    } finally {
        saveButton.textContent = originalText;
    }
}

// Delete post
async function deletePost(id) {
    if (!confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) throw new Error('Failed to delete post');

        showNotification('Post deleted successfully!', 'success');
        loadPosts();
    } catch (error) {
        console.error('Error deleting post:', error);
        showNotification('Failed to delete post', 'error');
    }
}

// Search posts
function searchPosts() {
    const searchTerm = document.getElementById('searchInput').value.trim();
    loadPosts(searchTerm);
}

// Clear search
function clearSearch() {
    document.getElementById('searchInput').value = '';
    document.getElementById('categoryFilter').value = '';
    loadPosts();
}

// Update category filter dropdown
function updateCategoryFilter(posts) {
    const categories = [...new Set(posts.map(p => p.category))].sort();
    const filterSelect = document.getElementById('categoryFilter');
    
    const currentValue = filterSelect.value;
    filterSelect.innerHTML = '<option value="">All Categories</option>' +
        categories.map(cat => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join('');
    
    if (currentValue && categories.includes(currentValue)) {
        filterSelect.value = currentValue;
    }
}

// Filter by category
function filterByCategory() {
    const selectedCategory = document.getElementById('categoryFilter').value;
    
    if (!selectedCategory) {
        displayPosts(allPosts);
        return;
    }

    const filtered = allPosts.filter(post => post.category === selectedCategory);
    displayPosts(filtered);
}

// Show/hide loading spinner
function showLoading(show) {
    document.getElementById('loadingSpinner').style.display = show ? 'block' : 'none';
    document.getElementById('postsContainer').style.display = show ? 'none' : 'grid';
}

// Show notification
function showNotification(message, type = 'info') {
    // Create toast notification
    const toastContainer = document.getElementById('toastContainer') || createToastContainer();
    
    const toast = document.createElement('div');
    toast.className = `toast align-items-center text-white bg-${type === 'error' ? 'danger' : type === 'success' ? 'success' : 'info'} border-0`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">${escapeHtml(message)}</div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
    `;
    
    toastContainer.appendChild(toast);
    const bsToast = new bootstrap.Toast(toast, { delay: 3000 });
    bsToast.show();
    
    toast.addEventListener('hidden.bs.toast', () => toast.remove());
}

// Create toast container
function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    container.style.zIndex = '9999';
    document.body.appendChild(container);
    return container;
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
