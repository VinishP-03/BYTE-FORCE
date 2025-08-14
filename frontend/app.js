// Global variables
let currentUser = null;
let currentSection = 'overview';
let uploadedFiles = [];
let mcqQuestions = [];
let currentMCQIndex = 0;
let mcqScore = 0;
let mcqStartTime = 0;

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
  initializeApp();
});

async function initializeApp() {
  // Show loading screen
  showLoadingScreen();

  // Check if user is logged in
  const token = localStorage.getItem('authToken');
  if (token) {
    try {
      const response = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        currentUser = data.user;
        showDashboard();
      } else {
        localStorage.removeItem('authToken');
        showLandingPage();
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      showLandingPage();
    }
  } else {
    showLandingPage();
  }

  // Hide loading screen after 2 seconds
  setTimeout(hideLoadingScreen, 2000);

  // Initialize event listeners
  initializeEventListeners();

  // Initialize animations
  initializeAnimations();
}

function showLoadingScreen() {
  document.getElementById('loadingScreen').classList.remove('hidden');
}

function hideLoadingScreen() {
  document.getElementById('loadingScreen').classList.add('hidden');
}

function showLandingPage() {
  document.getElementById('dashboard').classList.add('hidden');
  document.getElementById('home').style.display = 'block';
  document.getElementById('features').style.display = 'block';
  document.getElementById('navAuth').classList.remove('hidden');
  document.getElementById('navUser').classList.add('hidden');
}

function showDashboard() {
  document.getElementById('dashboard').classList.remove('hidden');
  document.getElementById('home').style.display = 'none';
  document.getElementById('features').style.display = 'none';
  document.getElementById('navAuth').classList.add('hidden');
  document.getElementById('navUser').classList.remove('hidden');

  if (currentUser) {
    updateUserInfo();
    loadUserData();
  }
}

function updateUserInfo() {
  document.getElementById('userName').textContent = currentUser.name;
  document.getElementById('profileName').textContent = currentUser.name;
  document.getElementById('profileEmail').textContent = currentUser.email;
  document.getElementById('userPoints').textContent = currentUser.points || 0;
  document.getElementById('profilePoints').textContent = currentUser.points || 0;
  document.getElementById('totalPoints').textContent = currentUser.points || 0;
}

async function loadUserData() {
  try {
    // Load user tasks
    const tasksResponse = await fetch(`/api/tasks/${currentUser._id}`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
    });
    if (tasksResponse.ok) {
      const tasks = await tasksResponse.json();
      updateTasksDisplay(tasks);
    }
  } catch (error) {
    console.error('Failed to load user data:', error);
  }
}

function initializeEventListeners() {
  // Navigation
  document.getElementById('loginBtn')?.addEventListener('click', () => openAuthModal('Login'));
  document.getElementById('signupBtn')?.addEventListener('click', () => openAuthModal('Sign Up'));
  document.getElementById('getStartedBtn')?.addEventListener('click', () => openAuthModal('Sign Up'));
  document.getElementById('closeModal')?.addEventListener('click', closeAuthModal);
  document.getElementById('logoutBtn')?.addEventListener('click', logout);

  // Auth form
  document.getElementById('authForm')?.addEventListener('submit', handleAuthSubmit);
  document.getElementById('authSwitchLink')?.addEventListener('click', switchAuthMode);
  document.getElementById('googleSignIn')?.addEventListener('click', handleGoogleSignIn);

  // Dashboard navigation
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const section = item.dataset.section;
      if (section) {
        switchDashboardSection(section);
      }
    });
  });

  // Upload functionality
  document.getElementById('uploadBtn')?.addEventListener('click', () => {
    document.getElementById('pdfUpload').click();
  });
  document.getElementById('pdfUpload')?.addEventListener('change', handleFileUpload);

  // Q&A functionality
  document.getElementById('askBtn')?.addEventListener('click', handleAskQuestion);

  // MCQ functionality
  document.getElementById('generateMCQBtn')?.addEventListener('click', handleGenerateMCQ);

  // Todo functionality
  document.getElementById('addTaskBtn')?.addEventListener('click', handleAddTask);

  // Rating functionality
  document.getElementById('rateUsBtn')?.addEventListener('click', openRatingModal);
  document.getElementById('closeRatingModal')?.addEventListener('click', closeRatingModal);
  document.getElementById('submitRating')?.addEventListener('click', handleSubmitRating);

  // Star rating
  document.querySelectorAll('.star-rating i').forEach((star, index) => {
    star.addEventListener('click', () => setStarRating(index + 1));
    star.addEventListener('mouseover', () => highlightStars(index + 1));
  });

  // Navbar scroll effect
  window.addEventListener('scroll', handleNavbarScroll);

  // Mobile menu
  document.getElementById('hamburger')?.addEventListener('click', toggleMobileMenu);
}

function initializeAnimations() {
  // Animate stats on scroll
  const observerOptions = {
    threshold: 0.5,
    rootMargin: '0px 0px -100px 0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateStats();
      }
    });
  }, observerOptions);

  const statsSection = document.querySelector('.hero-stats');
  if (statsSection) {
    observer.observe(statsSection);
  }
}

function animateStats() {
  const stats = document.querySelectorAll('.stat-number');
  stats.forEach(stat => {
    const target = parseInt(stat.textContent.replace(/\D/g, ''));
    animateNumber(stat, 0, target, 2000);
  });
}

function animateNumber(element, start, end, duration) {
  const range = end - start;
  const increment = range / (duration / 16);
  let current = start;

  const timer = setInterval(() => {
    current += increment;
    if (current >= end) {
      current = end;
      clearInterval(timer);
    }

    const suffix = element.textContent.includes('+') ? '+' :
                  element.textContent.includes('%') ? '%' : '';
    element.textContent = Math.floor(current) + suffix;
  }, 16);
}

// Authentication functions
function openAuthModal(type) {
  const modal = document.getElementById('authModal');
  const title = document.getElementById('modalTitle');
  const nameGroup = document.getElementById('nameGroup');
  const confirmPasswordGroup = document.getElementById('confirmPasswordGroup');
  const schoolGroup = document.getElementById('schoolGroup');
  const submitText = document.getElementById('authSubmitText');
  const googleText = document.getElementById('googleSignInText');
  const switchText = document.getElementById('authSwitchText');
  const switchLink = document.getElementById('authSwitchLink');

  title.textContent = type;
  submitText.textContent = type;

  if (type === 'Login') {
    nameGroup.classList.add('hidden');
    confirmPasswordGroup.classList.add('hidden');
    schoolGroup.classList.add('hidden');
    googleText.textContent = 'Sign in with Google';
    switchText.innerHTML = 'Don\'t have an account? <a href="#" id="authSwitchLink">Sign up</a>';
  } else {
    nameGroup.classList.remove('hidden');
    confirmPasswordGroup.classList.remove('hidden');
    schoolGroup.classList.remove('hidden');
    googleText.textContent = 'Sign up with Google';
    switchText.innerHTML = 'Already have an account? <a href="#" id="authSwitchLink">Login</a>';
  }

  // Re-attach event listener for switch link
  document.getElementById('authSwitchLink').addEventListener('click', switchAuthMode);

  modal.classList.remove('hidden');
}

function closeAuthModal() {
  document.getElementById('authModal').classList.add('hidden');
  document.getElementById('authForm').reset();
}

function switchAuthMode(e) {
  e.preventDefault();
  const currentMode = document.getElementById('modalTitle').textContent;
  const newMode = currentMode === 'Login' ? 'Sign Up' : 'Login';
  openAuthModal(newMode);
}

async function handleAuthSubmit(e) {
  e.preventDefault();

  const mode = document.getElementById('modalTitle').textContent;
  const email = document.getElementById('authEmail').value;
  const password = document.getElementById('authPassword').value;
  const name = document.getElementById('authName').value;
  const school = document.getElementById('authSchool').value;
  const confirmPassword = document.getElementById('authConfirmPassword').value;

  // Validation
  if (!email || !password) {
    showNotification('Please fill in all required fields', 'error');
    return;
  }

  if (mode === 'Sign Up') {
    if (!name) {
      showNotification('Please enter your full name', 'error');
      return;
    }
    if (password !== confirmPassword) {
      showNotification('Passwords do not match', 'error');
      return;
    }
    if (password.length < 6) {
      showNotification('Password must be at least 6 characters', 'error');
      return;
    }
  }

  // Show loading
  const submitBtn = document.getElementById('authSubmit');
  const loadingSpinner = document.getElementById('authLoading');
  const submitText = document.getElementById('authSubmitText');

  submitBtn.disabled = true;
  loadingSpinner.classList.remove('hidden');
  submitText.classList.add('hidden');

  try {
    const url = mode === 'Login' ? '/api/auth/login' : '/api/auth/signup';
    const body = mode === 'Login'
      ? { email, password }
      : { name, email, password, school };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const data = await response.json();

    if (response.ok) {
      if (mode === 'Login') {
        if (data.token) {
          localStorage.setItem('authToken', data.token);
          // Get user info
          const userResponse = await fetch('/api/auth/me', {
            headers: { 'Authorization': `Bearer ${data.token}` }
          });
          if (userResponse.ok) {
            const userData = await userResponse.json();
            currentUser = userData.user;
            showDashboard();
            closeAuthModal();
            showNotification('Welcome back!', 'success');
          }
        }
      } else {
        showNotification('Account created! Please check your email to verify your account.', 'success');
        closeAuthModal();
      }
    } else {
      showNotification(data.message || 'Authentication failed', 'error');
    }
  } catch (error) {
    console.error('Auth error:', error);
    showNotification('Network error. Please try again.', 'error');
  } finally {
    submitBtn.disabled = false;
    loadingSpinner.classList.add('hidden');
    submitText.classList.remove('hidden');
  }
}

function handleGoogleSignIn() {
  // This would integrate with Google OAuth
  showNotification('Google Sign-In will be implemented with proper OAuth setup', 'warning');
}

function logout() {
  localStorage.removeItem('authToken');
  currentUser = null;
  showLandingPage();
  showNotification('Logged out successfully', 'success');
}

// Dashboard functions
function switchDashboardSection(sectionName) {
  // Update navigation
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.remove('active');
  });
  document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

  // Update content
  document.querySelectorAll('.dashboard-section').forEach(section => {
    section.classList.remove('active');
  });
  document.getElementById(`${sectionName}Section`).classList.add('active');

  currentSection = sectionName;

  // Load section-specific data
  loadSectionData(sectionName);
}

async function loadSectionData(sectionName) {
  switch (sectionName) {
    case 'overview':
      loadOverviewData();
      break;
    case 'achievements':
      loadAchievementsData();
      break;
    case 'leaderboard':
      loadLeaderboardData();
      break;
    case 'community':
      loadCommunityData();
      break;
    case 'ai-assistant':
      loadAIAssistantData();
      break;
    case 'exam-prep':
      loadExamPrepData();
      break;
    case 'mindmap':
      loadMindMapData();
      break;
    case 'pdf-qa':
      loadPDFQAData();
      break;
    case 'smart-mcq':
      loadSmartMCQData();
      break;
    case 'todo':
      loadTodoData();
      break;
    case 'connect':
      loadConnectData();
      break;
    case 'contact':
      loadContactData();
      break;
  }
}

function loadOverviewData() {
  // Update activity list
  const activities = [
    { icon: 'fas fa-upload', text: 'Uploaded "Mathematics Chapter 5.pdf"', time: '2 hours ago' },
    { icon: 'fas fa-check', text: 'Completed task: "Review Physics Notes"', time: '1 day ago' },
    { icon: 'fas fa-brain', text: 'Answered 5 MCQ questions', time: '2 days ago' },
    { icon: 'fas fa-users', text: 'Helped a classmate with Chemistry', time: '3 days ago' }
  ];

  const activityList = document.getElementById('activityList');
  activityList.innerHTML = activities.map(activity => `
    <div class="activity-item">
      <i class="${activity.icon}"></i>
      <span>${activity.text}</span>
      <time>${activity.time}</time>
    </div>
  `).join('');
}

async function loadLeaderboardData() {
  // This would fetch real leaderboard data
  const leaderboardData = [
    { rank: 1, name: 'Alice Johnson', subject: 'Computer Science', points: 1250, avatar: 'https://via.placeholder.com/40' },
    { rank: 2, name: 'Bob Smith', subject: 'Mathematics', points: 1180, avatar: 'https://via.placeholder.com/40' },
    { rank: 3, name: 'Carol Davis', subject: 'Physics', points: 1050, avatar: 'https://via.placeholder.com/40' },
    { rank: 4, name: 'David Wilson', subject: 'Chemistry', points: 980, avatar: 'https://via.placeholder.com/40' },
    { rank: 5, name: 'Eva Brown', subject: 'Biology', points: 920, avatar: 'https://via.placeholder.com/40' }
  ];

  const leaderboardList = document.getElementById('leaderboardList');
  leaderboardList.innerHTML = leaderboardData.map(user => `
    <div class="leaderboard-item rank-${user.rank <= 3 ? user.rank : ''}">
      <div class="rank">${user.rank}</div>
      <img src="${user.avatar}" alt="User" class="user-avatar">
      <div class="user-info">
        <h4>${user.name}</h4>
        <span>${user.subject}</span>
      </div>
      <div class="points">${user.points} pts</div>
    </div>
  `).join('');
}

async function loadCommunityData() {
  try {
    const response = await fetch('/api/community/posts', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
    });

    if (response.ok) {
      const data = await response.json();
      displayCommunityPosts(data.posts);
    } else {
      // Fallback to mock data
      displayMockCommunityData();
    }
  } catch (error) {
    console.error('Failed to load community data:', error);
    displayMockCommunityData();
  }
}

function displayCommunityPosts(posts) {
  const postsList = document.getElementById('postsList');
  postsList.innerHTML = posts.map(post => `
    <div class="post" data-post-id="${post._id}">
      <div class="post-header">
        <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(post.author.name)}&background=667eea&color=fff" alt="User" class="post-avatar">
        <div class="post-info">
          <h4>${post.author.name}</h4>
          <span>${formatTimeAgo(post.createdAt)}</span>
          ${post.subject ? `<span class="post-subject">${post.subject}</span>` : ''}
        </div>
        <div class="post-type">
          <span class="type-badge ${post.type}">${formatPostType(post.type)}</span>
        </div>
      </div>
      <div class="post-content">
        <p>${post.content}</p>
        ${post.tags && post.tags.length > 0 ? `
          <div class="post-tags">
            ${post.tags.map(tag => `<span class="tag">#${tag}</span>`).join('')}
          </div>
        ` : ''}
      </div>
      <div class="post-actions">
        <button class="btn-icon like-btn ${post.isLikedByUser ? 'liked' : ''}" onclick="togglePostLike('${post._id}')">
          <i class="fas fa-thumbs-up"></i> <span class="like-count">${post.likeCount}</span>
        </button>
        <button class="btn-icon comment-btn" onclick="toggleComments('${post._id}')">
          <i class="fas fa-comment"></i> ${post.commentCount}
        </button>
        <button class="btn-icon" onclick="sharePost('${post._id}')">
          <i class="fas fa-share"></i>
        </button>
        ${post.type === 'help_request' && !post.isResolved ? `
          <button class="btn-icon resolve-btn" onclick="markAsResolved('${post._id}')">
            <i class="fas fa-check"></i> Mark Resolved
          </button>
        ` : ''}
      </div>
      <div class="post-comments hidden" id="comments-${post._id}">
        <div class="comments-list">
          ${post.comments.map(comment => `
            <div class="comment">
              <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(comment.author.name)}&background=667eea&color=fff" alt="User" class="comment-avatar">
              <div class="comment-content">
                <strong>${comment.author.name}</strong>
                <p>${comment.content}</p>
                <span class="comment-time">${formatTimeAgo(comment.createdAt)}</span>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="comment-input">
          <input type="text" placeholder="Add a comment..." id="comment-input-${post._id}">
          <button class="btn-primary" onclick="addComment('${post._id}')">Post</button>
        </div>
      </div>
    </div>
  `).join('');
}

function displayMockCommunityData() {
  const posts = [
    {
      _id: 'mock1',
      author: { name: 'John Doe' },
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      content: 'Can someone explain the concept of derivatives in calculus?',
      type: 'help_request',
      subject: 'Mathematics',
      likeCount: 5,
      commentCount: 3,
      isLikedByUser: false,
      comments: [],
      tags: ['calculus', 'derivatives']
    },
    {
      _id: 'mock2',
      author: { name: 'Jane Smith' },
      createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
      content: 'Just finished my chemistry lab report. Happy to help anyone with similar assignments!',
      type: 'knowledge_share',
      subject: 'Chemistry',
      likeCount: 8,
      commentCount: 2,
      isLikedByUser: false,
      comments: [],
      tags: ['chemistry', 'lab-report']
    }
  ];

  displayCommunityPosts(posts);
}

// File upload functions
async function handleFileUpload(e) {
  const files = Array.from(e.target.files);

  for (const file of files) {
    if (file.type === 'application/pdf') {
      await uploadFile(file);
    } else {
      showNotification('Please select only PDF files', 'error');
    }
  }
}

async function uploadFile(file) {
  const formData = new FormData();
  formData.append('pdf', file);

  try {
    showNotification('Uploading file...', 'info');

    const response = await fetch('/api/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: formData
    });

    if (response.ok) {
      const data = await response.json();
      uploadedFiles.push({
        name: file.name,
        size: formatFileSize(file.size),
        uploadedAt: new Date()
      });
      updateFileList();
      showNotification('File uploaded successfully!', 'success');
    } else {
      showNotification('Failed to upload file', 'error');
    }
  } catch (error) {
    console.error('Upload error:', error);
    showNotification('Upload failed. Please try again.', 'error');
  }
}

function updateFileList() {
  const fileList = document.getElementById('fileList');
  fileList.innerHTML = uploadedFiles.map(file => `
    <div class="file-item">
      <div class="file-icon">
        <i class="fas fa-file-pdf"></i>
      </div>
      <div class="file-info">
        <div class="file-name">${file.name}</div>
        <div class="file-size">${file.size}</div>
      </div>
      <button class="btn-icon" onclick="removeFile('${file.name}')">
        <i class="fas fa-trash"></i>
      </button>
    </div>
  `).join('');
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function removeFile(fileName) {
  uploadedFiles = uploadedFiles.filter(file => file.name !== fileName);
  updateFileList();
  showNotification('File removed', 'info');
}

// Q&A functions
async function handleAskQuestion() {
  const questionInput = document.getElementById('questionInput');
  const question = questionInput.value.trim();

  if (!question) {
    showNotification('Please enter a question', 'error');
    return;
  }

  if (uploadedFiles.length === 0) {
    showNotification('Please upload some study materials first', 'warning');
    return;
  }

  try {
    showNotification('Getting answer...', 'info');

    const response = await fetch('/api/ask', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({ question })
    });

    if (response.ok) {
      const data = await response.json();
      addQAToHistory(question, data.answer);
      questionInput.value = '';
      showNotification('Answer received!', 'success');
    } else {
      showNotification('Failed to get answer', 'error');
    }
  } catch (error) {
    console.error('Q&A error:', error);
    showNotification('Failed to get answer. Please try again.', 'error');
  }
}

function addQAToHistory(question, answer) {
  const qaHistory = document.getElementById('qaHistory');
  const qaItem = document.createElement('div');
  qaItem.className = 'qa-item';
  qaItem.innerHTML = `
    <div class="question">
      <i class="fas fa-user"></i>
      <span>${question}</span>
    </div>
    <div class="answer">
      <i class="fas fa-robot"></i>
      <span>${answer}</span>
    </div>
  `;
  qaHistory.insertBefore(qaItem, qaHistory.firstChild);
}

// MCQ functions
async function handleGenerateMCQ() {
  const topicInput = document.getElementById('mcqTopic');
  const topic = topicInput.value.trim();

  if (!topic) {
    showNotification('Please enter a topic', 'error');
    return;
  }

  const loadingDiv = document.getElementById('mcqLoading');
  const mcqContainer = document.getElementById('mcqContainer');
  const mcqList = document.getElementById('mcqList');

  loadingDiv.classList.remove('hidden');
  mcqList.innerHTML = '';

  try {
    const response = await fetch('/api/generate_mcq', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({ topic })
    });

    if (response.ok) {
      const data = await response.json();
      mcqQuestions = parseMCQResponse(data.mcqs);
      displayMCQQuestions();
      currentMCQIndex = 0;
      mcqScore = 0;
      showNotification('MCQ questions generated!', 'success');
    } else {
      showNotification('Failed to generate MCQ questions', 'error');
    }
  } catch (error) {
    console.error('MCQ generation error:', error);
    showNotification('Failed to generate questions. Please try again.', 'error');
  } finally {
    loadingDiv.classList.add('hidden');
  }
}

function parseMCQResponse(mcqText) {
  // This is a simplified parser - in production, you'd want more robust parsing
  const questions = [];
  const lines = mcqText.split('\n').filter(line => line.trim());

  let currentQuestion = null;

  for (const line of lines) {
    if (line.match(/^\d+\./)) {
      if (currentQuestion) {
        questions.push(currentQuestion);
      }
      currentQuestion = {
        question: line.replace(/^\d+\./, '').trim(),
        options: [],
        correct: 0
      };
    } else if (line.match(/^[A-D]\)/)) {
      if (currentQuestion) {
        currentQuestion.options.push(line.replace(/^[A-D]\)/, '').trim());
      }
    }
  }

  if (currentQuestion) {
    questions.push(currentQuestion);
  }

  return questions.slice(0, 5); // Limit to 5 questions
}

function displayMCQQuestions() {
  const mcqList = document.getElementById('mcqList');
  mcqList.innerHTML = mcqQuestions.map((q, index) => `
    <div class="mcq-question" data-index="${index}">
      <div class="question-header">
        <h4>Question ${index + 1}</h4>
        <span class="difficulty-badge ${q.difficulty || 'medium'}">${(q.difficulty || 'medium').toUpperCase()}</span>
        ${q.source ? `<span class="source-badge">${q.source === 'database' ? 'FAQ' : 'AI'}</span>` : ''}
      </div>
      <p class="question-text">${q.question}</p>
      <div class="mcq-options">
        ${q.options.map((option, optIndex) => `
          <div class="mcq-option" data-question="${index}" data-option="${optIndex}">
            <span class="option-letter">${String.fromCharCode(65 + optIndex)}</span>
            <span class="option-text">${option}</span>
          </div>
        `).join('')}
      </div>
      ${q.explanation ? `<div class="explanation hidden" id="explanation-${index}">
        <strong>Explanation:</strong> ${q.explanation}
      </div>` : ''}
    </div>
  `).join('');

  // Add click handlers for options
  document.querySelectorAll('.mcq-option').forEach(option => {
    option.addEventListener('click', handleMCQOptionClick);
  });

  // Add submit button
  const submitBtn = document.createElement('button');
  submitBtn.className = 'btn-primary btn-submit-mcq';
  submitBtn.innerHTML = '<i class="fas fa-check"></i> Submit Quiz';
  submitBtn.addEventListener('click', submitMCQQuiz);
  mcqList.appendChild(submitBtn);

  // Start timer
  mcqStartTime = Date.now();
}

function handleMCQOptionClick(e) {
  const questionIndex = e.target.dataset.question;
  const optionIndex = e.target.dataset.option;

  // Remove previous selection
  document.querySelectorAll(`[data-question="${questionIndex}"]`).forEach(opt => {
    opt.classList.remove('selected');
  });

  // Add selection to clicked option
  e.target.classList.add('selected');

  // Store answer
  mcqQuestions[questionIndex].selectedAnswer = parseInt(optionIndex);
}

async function submitMCQQuiz() {
  const timeSpent = Math.floor((Date.now() - mcqStartTime) / 1000); // in seconds
  let score = 0;
  const answers = [];

  // Calculate score and prepare answers for submission
  mcqQuestions.forEach((question, index) => {
    const options = document.querySelectorAll(`[data-question="${index}"]`);
    const isCorrect = question.selectedAnswer === question.correct;

    if (isCorrect) {
      score++;
      options[question.correct].classList.add('correct');
    } else {
      if (question.selectedAnswer !== undefined) {
        options[question.selectedAnswer].classList.add('incorrect');
      }
      options[question.correct].classList.add('correct');
    }

    // Show explanation if available
    const explanationDiv = document.getElementById(`explanation-${index}`);
    if (explanationDiv) {
      explanationDiv.classList.remove('hidden');
    }

    answers.push({
      mcqId: question.id,
      selectedAnswer: question.selectedAnswer,
      isCorrect: isCorrect
    });
  });

  mcqScore = score;

  // Submit to backend
  try {
    const response = await fetch('/api/mcq/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({
        answers,
        topic: document.getElementById('mcqTopic').value,
        timeSpent
      })
    });

    if (response.ok) {
      const data = await response.json();
      showMCQResults(data);

      // Update user points
      if (currentUser) {
        currentUser.points = (currentUser.points || 0) + data.pointsEarned;
        updateUserInfo();
      }

      showNotification(`Quiz completed! Earned ${data.pointsEarned} points`, 'success');
    } else {
      showMCQResults({ score, totalQuestions: mcqQuestions.length, pointsEarned: score * 2 });
      showNotification('Quiz completed (offline mode)', 'warning');
    }
  } catch (error) {
    console.error('MCQ submission error:', error);
    showMCQResults({ score, totalQuestions: mcqQuestions.length, pointsEarned: score * 2 });
    showNotification('Quiz completed (offline mode)', 'warning');
  }

  // Disable submit button
  document.querySelector('.btn-submit-mcq').disabled = true;
  document.querySelector('.btn-submit-mcq').textContent = 'Quiz Submitted';
}

function showMCQResults(data) {
  const resultsDiv = document.getElementById('mcqResults');
  const score = data ? data.score : mcqScore;
  const totalQuestions = data ? data.totalQuestions : mcqQuestions.length;
  const pointsEarned = data ? data.pointsEarned : mcqScore * 2;

  document.getElementById('scoreValue').textContent = score;
  document.getElementById('correctAnswers').textContent = score;
  document.getElementById('pointsEarned').textContent = pointsEarned;

  // Calculate percentage
  const percentage = Math.round((score / totalQuestions) * 100);

  // Add performance message
  let performanceMessage = '';
  if (percentage >= 90) {
    performanceMessage = '🎉 Excellent! You\'re mastering this topic!';
  } else if (percentage >= 70) {
    performanceMessage = '👍 Good job! Keep practicing to improve further.';
  } else if (percentage >= 50) {
    performanceMessage = '📚 Not bad! Review the explanations and try again.';
  } else {
    performanceMessage = '💪 Keep studying! Practice makes perfect.';
  }

  // Update results display
  const resultsContent = document.querySelector('#mcqResults .results-summary');
  if (resultsContent) {
    resultsContent.innerHTML = `
      <div class="score">
        <span class="score-value">${score}</span>
        <span class="score-total">/ ${totalQuestions}</span>
      </div>
      <div class="score-details">
        <p>Correct: <span>${score}</span></p>
        <p>Percentage: <span>${percentage}%</span></p>
        <p>Points Earned: <span>${pointsEarned}</span></p>
        <p class="performance-message">${performanceMessage}</p>
      </div>
    `;
  }

  resultsDiv.classList.remove('hidden');

  // Update retry button handler
  const retryBtn = document.getElementById('retryMCQ');
  retryBtn.onclick = () => {
    resultsDiv.classList.add('hidden');
    document.getElementById('mcqList').innerHTML = '';
    document.getElementById('mcqTopic').value = '';
    mcqQuestions = [];
    mcqScore = 0;
  };
}

async function updateUserPoints(points) {
  try {
    await fetch('/api/user/points', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({ points })
    });
  } catch (error) {
    console.error('Failed to update points:', error);
  }
}

// Task management functions
async function handleAddTask() {
  const taskInput = document.getElementById('taskInput');
  const taskDate = document.getElementById('taskDate');

  const text = taskInput.value.trim();
  const due = taskDate.value;

  if (!text) {
    showNotification('Please enter a task description', 'error');
    return;
  }

  if (!due) {
    showNotification('Please select a due date', 'error');
    return;
  }

  try {
    const response = await fetch('/api/tasks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({
        userId: currentUser._id,
        text,
        due: new Date(due)
      })
    });

    if (response.ok) {
      const task = await response.json();
      addTaskToList(task);
      taskInput.value = '';
      taskDate.value = '';
      showNotification('Task added successfully!', 'success');
    } else {
      showNotification('Failed to add task', 'error');
    }
  } catch (error) {
    console.error('Add task error:', error);
    showNotification('Failed to add task. Please try again.', 'error');
  }
}

function addTaskToList(task) {
  const todoList = document.getElementById('todoList');
  const taskElement = document.createElement('div');
  taskElement.className = 'todo-item';
  taskElement.innerHTML = `
    <div class="todo-checkbox">
      <input type="checkbox" id="task-${task._id}" ${task.completed ? 'checked' : ''}>
      <label for="task-${task._id}"></label>
    </div>
    <div class="todo-content">
      <span class="todo-text">${task.text}</span>
      <span class="todo-date">Due: ${new Date(task.due).toLocaleDateString()}</span>
    </div>
    <div class="todo-actions">
      <button class="btn-icon" onclick="editTask('${task._id}')" title="Edit">
        <i class="fas fa-edit"></i>
      </button>
      <button class="btn-icon" onclick="deleteTask('${task._id}')" title="Delete">
        <i class="fas fa-trash"></i>
      </button>
    </div>
  `;

  // Add event listener for checkbox
  const checkbox = taskElement.querySelector('input[type="checkbox"]');
  checkbox.addEventListener('change', () => toggleTaskComplete(task._id, checkbox.checked));

  todoList.appendChild(taskElement);
}

async function toggleTaskComplete(taskId, completed) {
  try {
    const response = await fetch(`/api/tasks/${taskId}/complete`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({ completed })
    });

    if (response.ok) {
      if (completed) {
        showNotification('Task completed! +1 point', 'success');
        if (currentUser) {
          currentUser.points = (currentUser.points || 0) + 1;
          updateUserInfo();
        }
      }
    } else {
      showNotification('Failed to update task', 'error');
    }
  } catch (error) {
    console.error('Toggle task error:', error);
    showNotification('Failed to update task', 'error');
  }
}

function updateTasksDisplay(tasks) {
  const todoList = document.getElementById('todoList');
  todoList.innerHTML = '';

  tasks.forEach(task => {
    addTaskToList(task);
  });

  // Update completed tasks count
  const completedCount = tasks.filter(task => task.completed).length;
  document.getElementById('completedTasks').textContent = completedCount;
}

// Rating functions
function openRatingModal() {
  document.getElementById('ratingModal').classList.remove('hidden');
}

function closeRatingModal() {
  document.getElementById('ratingModal').classList.add('hidden');
  document.getElementById('feedbackText').value = '';
  resetStarRating();
}

function setStarRating(rating) {
  const stars = document.querySelectorAll('.star-rating i');
  stars.forEach((star, index) => {
    if (index < rating) {
      star.classList.add('active');
    } else {
      star.classList.remove('active');
    }
  });

  // Store rating
  document.getElementById('starRating').dataset.rating = rating;
}

function highlightStars(rating) {
  const stars = document.querySelectorAll('.star-rating i');
  stars.forEach((star, index) => {
    if (index < rating) {
      star.style.color = '#ffe66d';
    } else {
      star.style.color = '#e2e8f0';
    }
  });
}

function resetStarRating() {
  const stars = document.querySelectorAll('.star-rating i');
  stars.forEach(star => {
    star.classList.remove('active');
    star.style.color = '#e2e8f0';
  });
  document.getElementById('starRating').dataset.rating = '0';
}

async function handleSubmitRating() {
  const rating = parseInt(document.getElementById('starRating').dataset.rating || '0');
  const feedback = document.getElementById('feedbackText').value.trim();

  if (rating === 0) {
    showNotification('Please select a rating', 'error');
    return;
  }

  try {
    const response = await fetch('/api/rate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({
        rating,
        feedback,
        user: currentUser ? currentUser.name : 'Anonymous',
        email: currentUser ? currentUser.email : 'anonymous@example.com'
      })
    });

    if (response.ok) {
      showNotification('Thank you for your feedback!', 'success');
      closeRatingModal();
    } else {
      showNotification('Failed to submit rating', 'error');
    }
  } catch (error) {
    console.error('Rating submission error:', error);
    showNotification('Failed to submit rating. Please try again.', 'error');
  }
}

// Utility functions
function showNotification(message, type = 'info') {
  const container = document.getElementById('notificationContainer');
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.innerHTML = `
    <div class="notification-content">
      <span>${message}</span>
      <button class="btn-icon" onclick="this.parentElement.parentElement.remove()">
        <i class="fas fa-times"></i>
      </button>
    </div>
  `;

  container.appendChild(notification);

  // Auto remove after 5 seconds
  setTimeout(() => {
    if (notification.parentElement) {
      notification.remove();
    }
  }, 5000);
}

function handleNavbarScroll() {
  const navbar = document.getElementById('navbar');
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
}

function toggleMobileMenu() {
  const navMenu = document.getElementById('navMenu');
  const hamburger = document.getElementById('hamburger');

  navMenu.classList.toggle('active');
  hamburger.classList.toggle('active');
}

// Video search function
async function handleVideoSearch() {
  const topicInput = document.getElementById('videoTopic');
  const topic = topicInput.value.trim();

  if (!topic) {
    showNotification('Please enter a search topic', 'error');
    return;
  }

  try {
    showNotification('Searching for videos...', 'info');

    const response = await fetch('/api/search-videos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({ topic })
    });

    if (response.ok) {
      const data = await response.json();
      displayVideoResults(data.videos);
      showNotification('Videos found!', 'success');
    } else {
      showNotification('Failed to search videos', 'error');
    }
  } catch (error) {
    console.error('Video search error:', error);
    showNotification('Failed to search videos. Please try again.', 'error');
  }
}

function displayVideoResults(videos) {
  const videoGrid = document.getElementById('videoGrid');
  videoGrid.innerHTML = videos.map(video => `
    <div class="video-card" onclick="window.open('${video.url}', '_blank')">
      <div class="video-thumbnail">
        <img src="${video.thumbnail}" alt="Video">
        <div class="play-button">
          <i class="fas fa-play"></i>
        </div>
      </div>
      <div class="video-info">
        <h4>${video.title}</h4>
        <p>${video.channel}</p>
        <span class="video-duration">${video.duration}</span>
      </div>
    </div>
  `).join('');
}

// Initialize video search
document.getElementById('searchVideosBtn')?.addEventListener('click', handleVideoSearch);

// Community functions
async function handlePostDiscussion() {
  const input = document.getElementById('discussionInput');
  const content = input.value.trim();

  if (!content) {
    showNotification('Please enter your discussion topic', 'error');
    return;
  }

  try {
    const response = await fetch('/api/community/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({
        content,
        type: 'discussion'
      })
    });

    if (response.ok) {
      const data = await response.json();
      input.value = '';
      showNotification('Discussion posted!', 'success');
      // Reload community data to show new post
      loadCommunityData();

      // Update user stats
      await updateUserStats('posts_created', 1);
    } else {
      showNotification('Failed to post discussion', 'error');
    }
  } catch (error) {
    console.error('Post discussion error:', error);
    showNotification('Failed to post discussion', 'error');
  }
}

function addPostToList(post) {
  const postsList = document.getElementById('postsList');
  const postElement = document.createElement('div');
  postElement.className = 'post';
  postElement.innerHTML = `
    <div class="post-header">
      <img src="${post.avatar}" alt="User" class="post-avatar">
      <div class="post-info">
        <h4>${post.user}</h4>
        <span>${post.time}</span>
      </div>
    </div>
    <div class="post-content">
      <p>${post.content}</p>
    </div>
    <div class="post-actions">
      <button class="btn-icon"><i class="fas fa-thumbs-up"></i> ${post.likes}</button>
      <button class="btn-icon"><i class="fas fa-comment"></i> ${post.comments}</button>
      <button class="btn-icon"><i class="fas fa-share"></i></button>
    </div>
  `;

  postsList.insertBefore(postElement, postsList.firstChild);
}

// Initialize community functions
document.getElementById('postDiscussionBtn')?.addEventListener('click', handlePostDiscussion);

// Tab switching for community
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tabName = btn.dataset.tab;

    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.remove('active');
    });
    document.getElementById(`${tabName}Tab`).classList.add('active');
  });
});

// Filter functionality for todos and leaderboard
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const filter = btn.dataset.filter || btn.dataset.period;

    // Update active filter
    btn.parentElement.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Apply filter logic here
    if (btn.parentElement.classList.contains('achievement-filters')) {
      filterAchievements(filter);
    } else {
      console.log('Filter applied:', filter);
    }
  });
});

// Achievements functions
async function loadAchievementsData() {
  if (!currentUser) return;

  try {
    const response = await fetch(`/api/achievements/${currentUser._id}`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('authToken')}` }
    });

    if (response.ok) {
      const data = await response.json();
      displayAchievements(data.achievements);
      updateAchievementStats(data.achievements);
    } else {
      showNotification('Failed to load achievements', 'error');
    }
  } catch (error) {
    console.error('Failed to load achievements:', error);
    showNotification('Failed to load achievements', 'error');
  }
}

function displayAchievements(achievements) {
  const achievementsGrid = document.getElementById('achievementsGrid');

  achievementsGrid.innerHTML = achievements.map(achievement => `
    <div class="achievement-card ${achievement.rarity} ${achievement.isCompleted ? 'completed' : ''}"
         data-category="${achievement.category}">
      <div class="achievement-header">
        <div class="achievement-icon">
          ${achievement.icon}
        </div>
        <div class="achievement-info">
          <h3>${achievement.name}</h3>
          <p>${achievement.description}</p>
        </div>
      </div>

      <div class="achievement-meta">
        <span class="achievement-category">${achievement.category}</span>
        <span class="achievement-points">+${achievement.points} pts</span>
      </div>

      <div class="achievement-progress">
        <div class="progress-header">
          <span class="progress-text">${achievement.progress}/${achievement.target}</span>
          <span class="progress-percentage">${Math.round(achievement.percentage)}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${achievement.percentage}%"></div>
        </div>
      </div>

      <div class="achievement-status ${achievement.isCompleted ? 'completed' : 'in-progress'}">
        ${achievement.isCompleted ? '🏆 Completed!' : 'In Progress'}
      </div>
    </div>
  `).join('');
}

function updateAchievementStats(achievements) {
  const completed = achievements.filter(a => a.isCompleted).length;
  const totalPoints = achievements.filter(a => a.isCompleted).reduce((sum, a) => sum + a.points, 0);
  const completionRate = Math.round((completed / achievements.length) * 100);

  document.getElementById('unlockedAchievements').textContent = completed;
  document.getElementById('achievementPoints').textContent = totalPoints;
  document.getElementById('completionRate').textContent = `${completionRate}%`;
}

function filterAchievements(filter) {
  const cards = document.querySelectorAll('.achievement-card');

  cards.forEach(card => {
    const category = card.dataset.category;
    const isCompleted = card.classList.contains('completed');

    let shouldShow = false;

    switch (filter) {
      case 'all':
        shouldShow = true;
        break;
      case 'completed':
        shouldShow = isCompleted;
        break;
      default:
        shouldShow = category === filter;
    }

    card.style.display = shouldShow ? 'block' : 'none';
  });
}

// Update user statistics
async function updateUserStats(metric, value, subject = null) {
  if (!currentUser) return;

  try {
    await fetch('/api/stats/update', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({
        userId: currentUser._id,
        metric,
        value,
        subject
      })
    });
  } catch (error) {
    console.error('Failed to update user stats:', error);
  }
}

// Update login streak on app initialization
async function updateLoginStreak() {
  if (!currentUser) return;

  const today = new Date().toDateString();
  const lastLogin = localStorage.getItem('lastLoginDate');

  if (lastLogin !== today) {
    const currentStreak = parseInt(localStorage.getItem('loginStreak') || '0');
    const newStreak = lastLogin === new Date(Date.now() - 86400000).toDateString() ? currentStreak + 1 : 1;

    localStorage.setItem('loginStreak', newStreak.toString());
    localStorage.setItem('lastLoginDate', today);

    await updateUserStats('login_streak', newStreak);
  }
}

// Call updateLoginStreak when user logs in
if (currentUser) {
  updateLoginStreak();
}

// === AI Assistant Functions ===
function loadAIAssistantData() {
  // Initialize AI assistant interface
  console.log('AI Assistant loaded');
}

let currentChatSession = null;

async function startAssessment() {
  document.getElementById('swotModal').classList.remove('hidden');
  initializeSWOTAnalysis();
}

async function startChat(type = 'general') {
  try {
    const response = await fetch('/api/chat/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({ type })
    });

    if (response.ok) {
      const data = await response.json();
      currentChatSession = data.sessionId;

      document.getElementById('chatInterface').classList.remove('hidden');
      document.getElementById('chatTitle').textContent = `AI Assistant - ${type.replace('_', ' ').toUpperCase()}`;

      // Clear previous messages
      document.getElementById('chatMessages').innerHTML = '';

      // Add welcome message
      addChatMessage('bot', data.chatSession.messages[0].content);
    } else {
      showNotification('Failed to start chat session', 'error');
    }
  } catch (error) {
    console.error('Start chat error:', error);
    showNotification('Failed to start chat session', 'error');
  }
}

function addChatMessage(sender, content) {
  const messagesContainer = document.getElementById('chatMessages');
  const messageDiv = document.createElement('div');
  messageDiv.className = `chat-message ${sender}`;

  const avatar = sender === 'user' ? currentUser?.name?.charAt(0) || 'U' : 'AI';

  messageDiv.innerHTML = `
    <div class="message-avatar">${avatar}</div>
    <div class="message-content">${content}</div>
  `;

  messagesContainer.appendChild(messageDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

async function sendChatMessage() {
  const input = document.getElementById('chatInputField');
  const message = input.value.trim();

  if (!message || !currentChatSession) return;

  // Add user message
  addChatMessage('user', message);
  input.value = '';

  try {
    const response = await fetch(`/api/chat/${currentChatSession}/message`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({ message })
    });

    if (response.ok) {
      const data = await response.json();
      addChatMessage('bot', data.response);
    } else {
      addChatMessage('bot', 'Sorry, I encountered an error. Please try again.');
    }
  } catch (error) {
    console.error('Send message error:', error);
    addChatMessage('bot', 'Sorry, I encountered an error. Please try again.');
  }
}

function startVoiceAssistant() {
  document.getElementById('voiceInterface').classList.remove('hidden');
  document.getElementById('chatInterface').classList.add('hidden');
}

let isRecording = false;
let mediaRecorder = null;

async function startVoiceRecording() {
  if (isRecording) return;

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);

    const audioChunks = [];
    mediaRecorder.ondataavailable = event => {
      audioChunks.push(event.data);
    };

    mediaRecorder.onstop = async () => {
      const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
      await processVoiceInput(audioBlob);
    };

    mediaRecorder.start();
    isRecording = true;

    document.getElementById('voiceStatus').textContent = 'Listening...';
    document.getElementById('startVoiceBtn').disabled = true;
    document.getElementById('stopVoiceBtn').disabled = false;

    // Add visual feedback
    document.querySelector('.voice-circle').style.background = 'linear-gradient(135deg, #e74c3c, #c0392b)';

  } catch (error) {
    console.error('Voice recording error:', error);
    showNotification('Failed to access microphone', 'error');
  }
}

function stopVoiceRecording() {
  if (!isRecording || !mediaRecorder) return;

  mediaRecorder.stop();
  mediaRecorder.stream.getTracks().forEach(track => track.stop());

  isRecording = false;
  document.getElementById('voiceStatus').textContent = 'Processing...';
  document.getElementById('startVoiceBtn').disabled = false;
  document.getElementById('stopVoiceBtn').disabled = true;

  // Reset visual feedback
  document.querySelector('.voice-circle').style.background = 'linear-gradient(135deg, var(--primary-color), var(--primary-dark))';
}

async function processVoiceInput(audioBlob) {
  try {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'voice.wav');

    const response = await fetch('/api/voice/process', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: formData
    });

    if (response.ok) {
      const data = await response.json();

      document.getElementById('voiceTranscript').innerHTML = `
        <h4>You said:</h4>
        <p>${data.transcription}</p>
      `;

      document.getElementById('voiceResponse').innerHTML = `
        <h4>AI Response:</h4>
        <p>${data.response}</p>
      `;

      // Play audio response if available
      if (data.audioResponse) {
        const audio = new Audio(data.audioResponse);
        audio.play();
      }

      document.getElementById('voiceStatus').textContent = 'Click to start speaking';
    } else {
      showNotification('Failed to process voice input', 'error');
      document.getElementById('voiceStatus').textContent = 'Error processing voice';
    }
  } catch (error) {
    console.error('Voice processing error:', error);
    showNotification('Failed to process voice input', 'error');
    document.getElementById('voiceStatus').textContent = 'Error processing voice';
  }
}

// === SWOT Analysis Functions ===
let currentSWOTStep = 0;
const swotSteps = ['strengths', 'weaknesses', 'opportunities', 'threats'];
let swotData = {
  strengths: [],
  weaknesses: [],
  opportunities: [],
  threats: []
};

function initializeSWOTAnalysis() {
  currentSWOTStep = 0;
  swotData = { strengths: [], weaknesses: [], opportunities: [], threats: [] };
  updateSWOTProgress();
  showSWOTStep(0);
}

function updateSWOTProgress() {
  const progress = ((currentSWOTStep + 1) / swotSteps.length) * 100;
  document.getElementById('swotProgressFill').style.width = `${progress}%`;
  document.getElementById('swotProgressText').textContent = `Step ${currentSWOTStep + 1} of ${swotSteps.length}`;
}

function showSWOTStep(stepIndex) {
  // Hide all steps
  document.querySelectorAll('.swot-step').forEach(step => {
    step.classList.remove('active');
  });

  // Show current step
  const stepId = swotSteps[stepIndex] + 'Step';
  document.getElementById(stepId).classList.add('active');

  // Update navigation buttons
  document.getElementById('swotPrevBtn').disabled = stepIndex === 0;
  document.getElementById('swotNextBtn').style.display = stepIndex === swotSteps.length - 1 ? 'none' : 'block';
  document.getElementById('swotSubmitBtn').style.display = stepIndex === swotSteps.length - 1 ? 'block' : 'none';
}

function nextSWOTStep() {
  if (currentSWOTStep < swotSteps.length - 1) {
    // Collect current step data
    collectSWOTStepData(currentSWOTStep);

    currentSWOTStep++;
    updateSWOTProgress();
    showSWOTStep(currentSWOTStep);
  }
}

function prevSWOTStep() {
  if (currentSWOTStep > 0) {
    currentSWOTStep--;
    updateSWOTProgress();
    showSWOTStep(currentSWOTStep);
  }
}

function collectSWOTStepData(stepIndex) {
  const stepName = swotSteps[stepIndex];
  const checkboxes = document.querySelectorAll(`input[name="${stepName}"]:checked`);
  const customText = document.getElementById(`${stepName}Custom`).value.trim();

  swotData[stepName] = [];

  // Collect checkbox values
  checkboxes.forEach(checkbox => {
    swotData[stepName].push({
      category: checkbox.value,
      description: checkbox.value,
      confidence: 3 // Default confidence
    });
  });

  // Add custom text if provided
  if (customText) {
    customText.split(',').forEach(item => {
      const trimmed = item.trim();
      if (trimmed) {
        swotData[stepName].push({
          category: 'Custom',
          description: trimmed,
          confidence: 3
        });
      }
    });
  }
}

async function submitSWOTAnalysis() {
  // Collect final step data
  collectSWOTStepData(currentSWOTStep);

  try {
    const response = await fetch('/api/profile/swot', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify(swotData)
    });

    if (response.ok) {
      showNotification('SWOT Analysis completed successfully!', 'success');
      document.getElementById('swotModal').classList.add('hidden');

      // Show results or recommendations
      showSWOTResults();
    } else {
      showNotification('Failed to save SWOT analysis', 'error');
    }
  } catch (error) {
    console.error('SWOT submission error:', error);
    showNotification('Failed to save SWOT analysis', 'error');
  }
}

function showSWOTResults() {
  // Create a simple results display
  const resultsHTML = `
    <div class="swot-results">
      <h3>Your SWOT Analysis Results</h3>
      <div class="swot-summary">
        <div class="swot-category">
          <h4>Strengths (${swotData.strengths.length})</h4>
          <ul>${swotData.strengths.map(s => `<li>${s.description}</li>`).join('')}</ul>
        </div>
        <div class="swot-category">
          <h4>Weaknesses (${swotData.weaknesses.length})</h4>
          <ul>${swotData.weaknesses.map(w => `<li>${w.description}</li>`).join('')}</ul>
        </div>
        <div class="swot-category">
          <h4>Opportunities (${swotData.opportunities.length})</h4>
          <ul>${swotData.opportunities.map(o => `<li>${o.description}</li>`).join('')}</ul>
        </div>
        <div class="swot-category">
          <h4>Threats (${swotData.threats.length})</h4>
          <ul>${swotData.threats.map(t => `<li>${t.description}</li>`).join('')}</ul>
        </div>
      </div>
    </div>
  `;

  // You could display this in a modal or section
  console.log('SWOT Results:', swotData);
}

// === Exam Preparation Functions ===
function loadExamPrepData() {
  loadExamCategories();
  loadPopularExams();
}

async function loadExamCategories() {
  try {
    const response = await fetch('/api/exams/categories');
    if (response.ok) {
      const data = await response.json();
      // Categories are already in the HTML, but you could dynamically load them here
    }
  } catch (error) {
    console.error('Failed to load exam categories:', error);
  }
}

async function loadPopularExams() {
  try {
    const response = await fetch('/api/exams/search?category=engineering');
    if (response.ok) {
      const data = await response.json();
      displayExamResults(data.exams.slice(0, 6)); // Show first 6 exams
    }
  } catch (error) {
    console.error('Failed to load popular exams:', error);
    displayMockExamData();
  }
}

function displayMockExamData() {
  const mockExams = [
    {
      examName: 'JEE Main',
      category: 'engineering',
      conductingBody: 'NTA',
      examDetails: {
        description: 'National level engineering entrance exam',
        importantDates: { examDate: new Date('2024-04-15') }
      }
    },
    {
      examName: 'NEET',
      category: 'medical',
      conductingBody: 'NTA',
      examDetails: {
        description: 'National level medical entrance exam',
        importantDates: { examDate: new Date('2024-05-05') }
      }
    },
    {
      examName: 'UPSC CSE',
      category: 'civil_services',
      conductingBody: 'UPSC',
      examDetails: {
        description: 'Civil Services Examination',
        importantDates: { examDate: new Date('2024-06-02') }
      }
    }
  ];

  displayExamResults(mockExams);
}

function displayExamResults(exams) {
  const resultsContainer = document.getElementById('examResults');

  resultsContainer.innerHTML = exams.map(exam => `
    <div class="exam-card" onclick="showExamDetails('${exam.examName}')">
      <div class="exam-card-header">
        <div>
          <h3>${exam.examName}</h3>
          <p>Conducted by: ${exam.conductingBody}</p>
        </div>
        <span class="exam-category-badge">${exam.category.replace('_', ' ')}</span>
      </div>
      <div class="exam-card-body">
        <p>${exam.examDetails.description}</p>
      </div>
      <div class="exam-card-footer">
        <span class="exam-date">
          ${exam.examDetails.importantDates?.examDate ?
            `Exam: ${new Date(exam.examDetails.importantDates.examDate).toLocaleDateString()}` :
            'Date TBA'}
        </span>
        <button class="btn-primary" onclick="event.stopPropagation(); viewExamResources('${exam.examName}')">
          View Resources
        </button>
      </div>
    </div>
  `).join('');
}

async function searchExams() {
  const query = document.getElementById('examSearchInput').value.trim();
  if (!query) return;

  try {
    const response = await fetch(`/api/exams/search?query=${encodeURIComponent(query)}`);
    if (response.ok) {
      const data = await response.json();
      displayExamResults(data.exams);
    } else {
      showNotification('Failed to search exams', 'error');
    }
  } catch (error) {
    console.error('Exam search error:', error);
    showNotification('Failed to search exams', 'error');
  }
}

async function filterExamsByCategory(category) {
  // Update active category button
  document.querySelectorAll('.category-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  event.target.classList.add('active');

  try {
    const url = category === 'all' ? '/api/exams/search' : `/api/exams/search?category=${category}`;
    const response = await fetch(url);

    if (response.ok) {
      const data = await response.json();
      displayExamResults(data.exams);
    } else {
      showNotification('Failed to filter exams', 'error');
    }
  } catch (error) {
    console.error('Exam filter error:', error);
    showNotification('Failed to filter exams', 'error');
  }
}

async function showExamDetails(examName) {
  try {
    const response = await fetch(`/api/exams/${encodeURIComponent(examName)}/details`);
    if (response.ok) {
      const data = await response.json();
      displayExamModal(data.exam);
    } else {
      showNotification('Failed to load exam details', 'error');
    }
  } catch (error) {
    console.error('Exam details error:', error);
    showNotification('Failed to load exam details', 'error');
  }
}

function displayExamModal(exam) {
  document.getElementById('examModalTitle').textContent = exam.examName;

  const modalBody = document.getElementById('examModalBody');
  modalBody.innerHTML = `
    <div class="exam-details-tabs">
      <button class="exam-tab active" onclick="showExamTab('overview')">Overview</button>
      <button class="exam-tab" onclick="showExamTab('syllabus')">Syllabus</button>
      <button class="exam-tab" onclick="showExamTab('pattern')">Exam Pattern</button>
      <button class="exam-tab" onclick="showExamTab('dates')">Important Dates</button>
    </div>

    <div id="overviewTab" class="exam-tab-content active">
      <h3>About ${exam.examName}</h3>
      <p><strong>Full Name:</strong> ${exam.examDetails.fullName || exam.examName}</p>
      <p><strong>Conducting Body:</strong> ${exam.conductingBody}</p>
      <p><strong>Description:</strong> ${exam.examDetails.description}</p>

      <h4>Eligibility Criteria</h4>
      <ul>
        <li><strong>Age Limit:</strong> ${exam.examDetails.eligibility?.ageLimit || 'Not specified'}</li>
        <li><strong>Educational Qualification:</strong> ${exam.examDetails.eligibility?.educationalQualification || 'Not specified'}</li>
        <li><strong>Nationality:</strong> ${exam.examDetails.eligibility?.nationality || 'Not specified'}</li>
      </ul>
    </div>

    <div id="syllabusTab" class="exam-tab-content">
      <h3>Syllabus</h3>
      ${exam.examDetails.syllabus ? exam.examDetails.syllabus.map(subject => `
        <div class="subject-syllabus">
          <h4>${subject.subject} (${subject.weightage})</h4>
          <p><strong>Difficulty:</strong> ${subject.difficulty}</p>
          <ul>
            ${subject.topics.map(topic => `<li>${topic}</li>`).join('')}
          </ul>
        </div>
      `).join('') : '<p>Syllabus information not available</p>'}
    </div>

    <div id="patternTab" class="exam-tab-content">
      <h3>Exam Pattern</h3>
      ${exam.examDetails.examPattern ? `
        <p><strong>Mode:</strong> ${exam.examDetails.examPattern.mode}</p>
        <p><strong>Duration:</strong> ${exam.examDetails.examPattern.duration}</p>
        <p><strong>Total Marks:</strong> ${exam.examDetails.examPattern.totalMarks}</p>

        <h4>Sections</h4>
        <table class="exam-pattern-table">
          <thead>
            <tr>
              <th>Section</th>
              <th>Questions</th>
              <th>Marks</th>
              <th>Time</th>
              <th>Negative Marking</th>
            </tr>
          </thead>
          <tbody>
            ${exam.examDetails.examPattern.sections.map(section => `
              <tr>
                <td>${section.name}</td>
                <td>${section.questions}</td>
                <td>${section.marks}</td>
                <td>${section.timeAllotted}</td>
                <td>${section.negativeMarking}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<p>Exam pattern information not available</p>'}
    </div>

    <div id="datesTab" class="exam-tab-content">
      <h3>Important Dates</h3>
      ${exam.examDetails.importantDates ? `
        <ul>
          <li><strong>Application Start:</strong> ${exam.examDetails.importantDates.applicationStart ? new Date(exam.examDetails.importantDates.applicationStart).toLocaleDateString() : 'TBA'}</li>
          <li><strong>Application End:</strong> ${exam.examDetails.importantDates.applicationEnd ? new Date(exam.examDetails.importantDates.applicationEnd).toLocaleDateString() : 'TBA'}</li>
          <li><strong>Exam Date:</strong> ${exam.examDetails.importantDates.examDate ? new Date(exam.examDetails.importantDates.examDate).toLocaleDateString() : 'TBA'}</li>
          <li><strong>Result Date:</strong> ${exam.examDetails.importantDates.resultDate ? new Date(exam.examDetails.importantDates.resultDate).toLocaleDateString() : 'TBA'}</li>
        </ul>
      ` : '<p>Important dates not available</p>'}
    </div>
  `;

  document.getElementById('examModal').classList.remove('hidden');
}

function showExamTab(tabName) {
  // Hide all tab contents
  document.querySelectorAll('.exam-tab-content').forEach(content => {
    content.classList.remove('active');
  });

  // Remove active class from all tabs
  document.querySelectorAll('.exam-tab').forEach(tab => {
    tab.classList.remove('active');
  });

  // Show selected tab content
  document.getElementById(tabName + 'Tab').classList.add('active');

  // Add active class to clicked tab
  event.target.classList.add('active');
}

async function viewExamResources(examName) {
  try {
    const response = await fetch(`/api/exams/${encodeURIComponent(examName)}/resources`);
    if (response.ok) {
      const data = await response.json();
      displayExamResources(examName, data.resources);
    } else {
      showNotification('Failed to load exam resources', 'error');
    }
  } catch (error) {
    console.error('Exam resources error:', error);
    showNotification('Failed to load exam resources', 'error');
  }
}

function displayExamResources(examName, resources) {
  // This could open a new modal or redirect to a resources page
  console.log(`Resources for ${examName}:`, resources);
  showNotification(`Loading resources for ${examName}...`, 'info');
}

// === Mind Map Functions ===
function loadMindMapData() {
  loadUserMindMaps();
}

async function loadUserMindMaps() {
  // Mock data for now
  const mockMindMaps = [
    {
      _id: '1',
      fileName: 'Mathematics Chapter 1.pdf',
      mindMap: { centralTopic: 'Algebra Basics' },
      processingStatus: { mindMapGeneration: 'completed' },
      uploadDate: new Date()
    },
    {
      _id: '2',
      fileName: 'Physics Mechanics.pdf',
      mindMap: { centralTopic: 'Newton\'s Laws' },
      processingStatus: { mindMapGeneration: 'completed' },
      uploadDate: new Date()
    }
  ];

  displayMindMaps(mockMindMaps);
}

function displayMindMaps(mindMaps) {
  const grid = document.getElementById('mindmapGrid');

  grid.innerHTML = mindMaps.map(mindMap => `
    <div class="mindmap-card" onclick="openMindMap('${mindMap._id}')">
      <div class="mindmap-card-header">
        <h4>${mindMap.fileName}</h4>
        <span class="mindmap-status ${mindMap.processingStatus.mindMapGeneration}">
          ${mindMap.processingStatus.mindMapGeneration}
        </span>
      </div>
      <div class="mindmap-preview">
        <i class="fas fa-project-diagram"></i>
        <p>Central Topic: ${mindMap.mindMap?.centralTopic || 'Processing...'}</p>
      </div>
      <div class="mindmap-meta">
        <small>Uploaded: ${new Date(mindMap.uploadDate).toLocaleDateString()}</small>
      </div>
    </div>
  `).join('');
}

async function uploadPDFForMindMap() {
  const input = document.getElementById('pdfUploadMindmap');
  const file = input.files[0];

  if (!file) {
    showNotification('Please select a PDF file', 'error');
    return;
  }

  if (file.type !== 'application/pdf') {
    showNotification('Please select a valid PDF file', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('pdf', file);

  try {
    // Show processing modal
    document.getElementById('pdfProcessingModal').classList.remove('hidden');
    updateProcessingStep('step-extraction', 'processing');

    const response = await fetch('/api/pdf/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: formData
    });

    if (response.ok) {
      const data = await response.json();
      showNotification('PDF uploaded successfully! Processing...', 'success');

      // Poll for processing status
      pollProcessingStatus(data.analysisId);
    } else {
      showNotification('Failed to upload PDF', 'error');
      document.getElementById('pdfProcessingModal').classList.add('hidden');
    }
  } catch (error) {
    console.error('PDF upload error:', error);
    showNotification('Failed to upload PDF', 'error');
    document.getElementById('pdfProcessingModal').classList.add('hidden');
  }
}

async function pollProcessingStatus(analysisId) {
  const pollInterval = setInterval(async () => {
    try {
      const response = await fetch(`/api/pdf/${analysisId}/status`);
      if (response.ok) {
        const data = await response.json();

        // Update processing steps
        Object.keys(data.status).forEach(step => {
          const stepElement = document.getElementById(`step-${step.replace('Generation', '').replace('extraction', 'extraction')}`);
          if (stepElement) {
            updateProcessingStep(stepElement.id, data.status[step]);
          }
        });

        if (data.isComplete) {
          clearInterval(pollInterval);
          document.getElementById('pdfProcessingModal').classList.add('hidden');
          showNotification('PDF processing completed!', 'success');
          loadUserMindMaps(); // Refresh the mind maps list
        }
      }
    } catch (error) {
      console.error('Status polling error:', error);
      clearInterval(pollInterval);
    }
  }, 2000); // Poll every 2 seconds
}

function updateProcessingStep(stepId, status) {
  const step = document.getElementById(stepId);
  if (!step) return;

  const statusIcon = step.querySelector('.step-status i');

  step.classList.remove('processing', 'completed', 'failed');
  step.classList.add(status);

  switch (status) {
    case 'processing':
      statusIcon.className = 'fas fa-spinner fa-spin';
      break;
    case 'completed':
      statusIcon.className = 'fas fa-check';
      break;
    case 'failed':
      statusIcon.className = 'fas fa-times';
      break;
    default:
      statusIcon.className = 'fas fa-clock';
  }
}

async function openMindMap(analysisId) {
  try {
    const response = await fetch(`/api/pdf/${analysisId}/mindmap`);
    if (response.ok) {
      const data = await response.json();
      displayMindMapViewer(data.mindMap, analysisId);
    } else {
      showNotification('Failed to load mind map', 'error');
    }
  } catch (error) {
    console.error('Mind map loading error:', error);
    showNotification('Failed to load mind map', 'error');
  }
}

function displayMindMapViewer(mindMap, analysisId) {
  document.getElementById('mindmapViewer').classList.remove('hidden');
  document.getElementById('mindmapTitle').textContent = mindMap.centralTopic;

  // Simple mind map visualization (you would use a library like D3.js or vis.js in production)
  const canvas = document.getElementById('mindmapCanvas');
  canvas.innerHTML = `
    <div class="simple-mindmap">
      <div class="central-node">${mindMap.centralTopic}</div>
      ${mindMap.nodes ? mindMap.nodes.map(node => `
        <div class="mind-node" style="left: ${node.position?.x || 0}px; top: ${node.position?.y || 0}px;">
          ${node.label}
        </div>
      `).join('') : ''}
    </div>
  `;

  // Load references
  loadMindMapReferences(analysisId);

  // Start study timer
  startStudyTimer(analysisId);
}

async function loadMindMapReferences(analysisId) {
  try {
    const response = await fetch(`/api/pdf/${analysisId}/references`);
    if (response.ok) {
      const data = await response.json();
      displayReferences(data.references);
    }
  } catch (error) {
    console.error('References loading error:', error);
  }
}

function displayReferences(references) {
  const referencesList = document.getElementById('referencesList');

  let referencesHTML = '';

  if (references.relatedBooks?.length > 0) {
    referencesHTML += '<h5>Related Books</h5>';
    references.relatedBooks.forEach(book => {
      referencesHTML += `
        <div class="reference-item">
          <h5>${book.title}</h5>
          <p>by ${book.author}</p>
        </div>
      `;
    });
  }

  if (references.onlineResources?.length > 0) {
    referencesHTML += '<h5>Online Resources</h5>';
    references.onlineResources.forEach(resource => {
      referencesHTML += `
        <div class="reference-item" onclick="window.open('${resource.url}', '_blank')">
          <h5>${resource.title}</h5>
          <p>${resource.description}</p>
        </div>
      `;
    });
  }

  if (references.examResources?.length > 0) {
    referencesHTML += '<h5>Exam Resources</h5>';
    references.examResources.forEach(resource => {
      referencesHTML += `
        <div class="reference-item" onclick="window.open('${resource.url}', '_blank')">
          <h5>${resource.examName} - ${resource.resourceType}</h5>
          <p>${resource.description}</p>
        </div>
      `;
    });
  }

  referencesList.innerHTML = referencesHTML || '<p>No references available</p>';
}

let studyTimer = null;
let studyStartTime = null;
let currentAnalysisId = null;

function startStudyTimer(analysisId) {
  currentAnalysisId = analysisId;
  studyStartTime = Date.now();

  studyTimer = setInterval(() => {
    const elapsed = Date.now() - studyStartTime;
    const hours = Math.floor(elapsed / 3600000);
    const minutes = Math.floor((elapsed % 3600000) / 60000);
    const seconds = Math.floor((elapsed % 60000) / 1000);

    document.getElementById('studyTimeDisplay').textContent =
      `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }, 1000);

  document.getElementById('startTimerBtn').textContent = 'Stop Timer';
  document.getElementById('startTimerBtn').onclick = stopStudyTimer;
}

async function stopStudyTimer() {
  if (studyTimer) {
    clearInterval(studyTimer);
    studyTimer = null;

    const studyTime = Math.floor((Date.now() - studyStartTime) / 60000); // in minutes

    // Record study time
    if (currentAnalysisId && studyTime > 0) {
      try {
        await fetch(`/api/pdf/${currentAnalysisId}/time`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('authToken')}`
          },
          body: JSON.stringify({ minutes: studyTime })
        });

        showNotification(`Study session recorded: ${studyTime} minutes`, 'success');
      } catch (error) {
        console.error('Failed to record study time:', error);
      }
    }

    document.getElementById('startTimerBtn').textContent = 'Start Timer';
    document.getElementById('startTimerBtn').onclick = () => startStudyTimer(currentAnalysisId);
  }
}

function closeMindMapViewer() {
  document.getElementById('mindmapViewer').classList.add('hidden');
  if (studyTimer) {
    stopStudyTimer();
  }
}

// === Event Listeners for New Features ===

// Chat interface event listeners
document.getElementById('sendChatBtn')?.addEventListener('click', sendChatMessage);
document.getElementById('chatInputField')?.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    sendChatMessage();
  }
});

document.getElementById('closeChatBtn')?.addEventListener('click', () => {
  document.getElementById('chatInterface').classList.add('hidden');
  currentChatSession = null;
});

// Voice assistant event listeners
document.getElementById('startVoiceBtn')?.addEventListener('click', startVoiceRecording);
document.getElementById('stopVoiceBtn')?.addEventListener('click', stopVoiceRecording);

// SWOT Analysis event listeners
document.getElementById('swotNextBtn')?.addEventListener('click', nextSWOTStep);
document.getElementById('swotPrevBtn')?.addEventListener('click', prevSWOTStep);
document.getElementById('swotSubmitBtn')?.addEventListener('click', submitSWOTAnalysis);
document.getElementById('closeSwotModal')?.addEventListener('click', () => {
  document.getElementById('swotModal').classList.add('hidden');
});

// Exam preparation event listeners
document.getElementById('examSearchBtn')?.addEventListener('click', searchExams);
document.getElementById('examSearchInput')?.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    searchExams();
  }
});

document.getElementById('closeExamModal')?.addEventListener('click', () => {
  document.getElementById('examModal').classList.add('hidden');
});

// Category filter event listeners
document.querySelectorAll('.category-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const category = e.target.dataset.category;
    filterExamsByCategory(category);
  });
});

// Mind map event listeners
document.getElementById('uploadPDFBtn')?.addEventListener('click', () => {
  document.getElementById('pdfUploadMindmap').click();
});

document.getElementById('pdfUploadMindmap')?.addEventListener('change', uploadPDFForMindMap);

document.getElementById('closeMindmapBtn')?.addEventListener('click', closeMindMapViewer);

document.getElementById('startTimerBtn')?.addEventListener('click', () => {
  if (currentAnalysisId) {
    startStudyTimer(currentAnalysisId);
  }
});

// Community tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const tabName = e.target.dataset.tab;

    // Update active tab button
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');

    // Show corresponding tab content
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.remove('active');
    });
    document.getElementById(tabName + 'Tab').classList.add('active');
  });
});

// Enhanced community post handlers
document.getElementById('postDiscussionBtn')?.addEventListener('click', handlePostDiscussion);
document.getElementById('postHelpBtn')?.addEventListener('click', handlePostHelp);
document.getElementById('shareKnowledgeBtn')?.addEventListener('click', handleShareKnowledge);

async function handlePostHelp() {
  const subject = document.getElementById('helpSubject').value.trim();
  const content = document.getElementById('helpContent').value.trim();

  if (!subject || !content) {
    showNotification('Please fill in both subject and content', 'error');
    return;
  }

  try {
    const response = await fetch('/api/community/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({
        content: `**Subject:** ${subject}\n\n${content}`,
        type: 'help_request',
        subject: subject
      })
    });

    if (response.ok) {
      document.getElementById('helpSubject').value = '';
      document.getElementById('helpContent').value = '';
      showNotification('Help request posted!', 'success');
      loadCommunityData();
    } else {
      showNotification('Failed to post help request', 'error');
    }
  } catch (error) {
    console.error('Post help error:', error);
    showNotification('Failed to post help request', 'error');
  }
}

async function handleShareKnowledge() {
  const title = document.getElementById('knowledgeTitle').value.trim();
  const content = document.getElementById('knowledgeContent').value.trim();

  if (!title || !content) {
    showNotification('Please fill in both title and content', 'error');
    return;
  }

  try {
    const response = await fetch('/api/community/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({
        content: `**${title}**\n\n${content}`,
        type: 'knowledge_share'
      })
    });

    if (response.ok) {
      document.getElementById('knowledgeTitle').value = '';
      document.getElementById('knowledgeContent').value = '';
      showNotification('Knowledge shared!', 'success');
      loadCommunityData();
    } else {
      showNotification('Failed to share knowledge', 'error');
    }
  } catch (error) {
    console.error('Share knowledge error:', error);
    showNotification('Failed to share knowledge', 'error');
  }
}

// Initialize new features when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  // Initialize any additional features that need DOM to be ready
  console.log('Enhanced StudyMate features initialized');

  // Check if user needs to complete profile setup
  if (currentUser && !localStorage.getItem('profileSetupComplete')) {
    setTimeout(() => {
      if (confirm('Would you like to complete your learning profile setup? This will help us provide better recommendations.')) {
        startAssessment();
      }
    }, 2000);
  }
});

// Add CSS for simple mind map visualization
const mindMapStyles = `
<style>
.simple-mindmap {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 400px;
}

.central-node {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: linear-gradient(135deg, var(--primary-color), var(--primary-dark));
  color: white;
  padding: 1rem 2rem;
  border-radius: 25px;
  font-weight: 600;
  font-size: 1.2rem;
  box-shadow: var(--shadow-lg);
  z-index: 10;
}

.mind-node {
  position: absolute;
  background: var(--bg-primary);
  border: 2px solid var(--primary-color);
  padding: 0.5rem 1rem;
  border-radius: 15px;
  font-size: 0.9rem;
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: var(--transition);
}

.mind-node:hover {
  transform: scale(1.05);
  box-shadow: var(--shadow-md);
}

.exam-pattern-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 1rem;
}

.exam-pattern-table th,
.exam-pattern-table td {
  padding: 0.75rem;
  text-align: left;
  border-bottom: 1px solid var(--border-color);
}

.exam-pattern-table th {
  background: var(--bg-secondary);
  font-weight: 600;
}

.subject-syllabus {
  margin-bottom: 2rem;
  padding: 1rem;
  border: 1px solid var(--border-color);
  border-radius: var(--border-radius);
}

.subject-syllabus h4 {
  color: var(--primary-color);
  margin-bottom: 0.5rem;
}

.swot-results {
  padding: 2rem;
  background: var(--bg-secondary);
  border-radius: var(--border-radius);
  margin: 1rem 0;
}

.swot-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
  margin-top: 1rem;
}

.swot-category {
  background: var(--bg-primary);
  padding: 1rem;
  border-radius: var(--border-radius);
  border-left: 4px solid var(--primary-color);
}

.swot-category h4 {
  margin-bottom: 0.5rem;
  color: var(--primary-color);
}

.swot-category ul {
  list-style: none;
  padding: 0;
}

.swot-category li {
  padding: 0.25rem 0;
  border-bottom: 1px solid var(--border-color);
}

.swot-category li:last-child {
  border-bottom: none;
}
</style>
`;

// Inject the styles
document.head.insertAdjacentHTML('beforeend', mindMapStyles);

// === PDF Q&A Functions ===
let currentQASession = null;

function loadPDFQAData() {
  console.log('PDF Q&A loaded');
  initializePDFQA();
}

function initializePDFQA() {
  const uploadArea = document.getElementById('pdfUploadArea');
  const fileInput = document.getElementById('pdfQAUpload');
  const browseBtn = document.getElementById('browsePDFBtn');

  // Drag and drop functionality
  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
  });

  uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
  });

  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const files = Array.from(e.dataTransfer.files).filter(file => file.type === 'application/pdf');
    if (files.length > 0) {
      handlePDFUpload(files);
    }
  });

  browseBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handlePDFUpload(Array.from(e.target.files));
    }
  });
}

async function handlePDFUpload(files) {
  const formData = new FormData();
  files.forEach(file => formData.append('pdfs', file));

  try {
    const response = await fetch('/api/pdf-qa/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: formData
    });

    if (response.ok) {
      const data = await response.json();
      currentQASession = data.sessionId;

      showNotification(`${data.filesCount} PDF(s) uploaded successfully!`, 'success');
      displayUploadedFiles(files);
      showQAInterface();
    } else {
      showNotification('Failed to upload PDFs', 'error');
    }
  } catch (error) {
    console.error('PDF upload error:', error);
    showNotification('Failed to upload PDFs', 'error');
  }
}

function displayUploadedFiles(files) {
  const uploadedFilesDiv = document.getElementById('uploadedFilesList');
  const filesList = document.getElementById('filesList');

  filesList.innerHTML = files.map(file => `
    <div class="file-item">
      <div class="file-info">
        <div class="file-icon">
          <i class="fas fa-file-pdf"></i>
        </div>
        <div class="file-details">
          <h5>${file.name}</h5>
          <p>${formatFileSize(file.size)} • Processing...</p>
        </div>
      </div>
      <div class="file-status status-processing">
        <i class="fas fa-spinner fa-spin"></i>
        <span>Processing</span>
      </div>
    </div>
  `).join('');

  uploadedFilesDiv.classList.remove('hidden');
}

function showQAInterface() {
  document.getElementById('qaInterface').classList.remove('hidden');
}

async function askQuestion() {
  const input = document.getElementById('questionInput');
  const question = input.value.trim();

  if (!question || !currentQASession) {
    showNotification('Please enter a question', 'error');
    return;
  }

  // Add question to conversation
  addQAItem(question, null, true);
  input.value = '';

  try {
    const response = await fetch(`/api/pdf-qa/${currentQASession}/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({ question })
    });

    if (response.ok) {
      const data = await response.json();

      // Update the last question item with the answer
      updateLastQAItem(data);

      // Update stats
      updateQAStats(data.pointsEarned);

      // Update user points
      await updateUserStats('points', data.pointsEarned);

      showNotification(`+${data.pointsEarned} points earned!`, 'success');
    } else {
      showNotification('Failed to get answer', 'error');
    }
  } catch (error) {
    console.error('Question error:', error);
    showNotification('Failed to get answer', 'error');
  }
}

function addQAItem(question, answerData = null, isLoading = false) {
  const conversation = document.getElementById('qaConversation');

  const qaItem = document.createElement('div');
  qaItem.className = 'qa-item';

  qaItem.innerHTML = `
    <div class="qa-question">${question}</div>
    <div class="qa-answer">
      ${isLoading ?
        '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Thinking...</div>' :
        generateAnswerHTML(answerData)
      }
    </div>
  `;

  conversation.appendChild(qaItem);
  conversation.scrollTop = conversation.scrollHeight;
}

function updateLastQAItem(answerData) {
  const conversation = document.getElementById('qaConversation');
  const lastAnswer = conversation.querySelector('.qa-item:last-child .qa-answer');

  lastAnswer.innerHTML = generateAnswerHTML(answerData);
}

function generateAnswerHTML(data) {
  if (!data) return '';

  let html = `<div class="qa-answer-content">${data.answer}</div>`;

  if (data.references && data.references.length > 0) {
    html += `
      <div class="qa-references">
        <h5>References:</h5>
        ${data.references.map(ref => `
          <div class="reference-item">
            <strong>${ref.filename}</strong> (Page ${ref.pageNumber})<br>
            <small>${ref.textSnippet}</small>
          </div>
        `).join('')}
      </div>
    `;
  }

  if (data.youtubeVideos && data.youtubeVideos.length > 0) {
    html += `
      <div class="qa-references">
        <h5>Related YouTube Videos:</h5>
        <div class="youtube-videos">
          ${data.youtubeVideos.map(video => `
            <div class="youtube-video" onclick="openYouTubeVideo('${video.videoId}')">
              <div class="video-thumbnail">
                <img src="${video.thumbnail}" alt="${video.title}">
                <div class="play-button">
                  <i class="fas fa-play"></i>
                </div>
              </div>
              <div class="video-info">
                <h6>${video.title}</h6>
                <div class="video-meta">
                  ${video.channelName} • ${video.duration} • ${video.viewCount}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  return html;
}

function openYouTubeVideo(videoId) {
  window.open(`https://www.youtube.com/watch?v=${videoId}`, '_blank');
}

function updateQAStats(pointsEarned) {
  const totalQuestions = document.getElementById('totalQuestions');
  const sessionPoints = document.getElementById('sessionPoints');

  const currentQuestions = parseInt(totalQuestions.textContent.split(' ')[0]) + 1;
  const currentPoints = parseInt(sessionPoints.textContent.split(' ')[0]) + pointsEarned;

  totalQuestions.textContent = `${currentQuestions} questions asked`;
  sessionPoints.textContent = `${currentPoints} points earned`;
}

// Quick question handlers
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('quick-btn')) {
    const question = e.target.dataset.question;
    document.getElementById('questionInput').value = question;
    askQuestion();
  }
});

// === Smart MCQ Functions ===
let currentMCQData = null;
let currentQuizSession = null;
let quizTimer = null;
let currentQuestionIndex = 0;
let userAnswers = [];

function loadSmartMCQData() {
  console.log('Smart MCQ loaded');
  initializeSmartMCQ();
}

function initializeSmartMCQ() {
  // Source selection handlers
  document.querySelectorAll('input[name="mcqSource"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      const uploadDiv = document.getElementById('uploadSourceDiv');
      const topicsDiv = document.getElementById('topicsSourceDiv');

      if (e.target.value === 'upload') {
        uploadDiv.classList.remove('hidden');
        topicsDiv.classList.add('hidden');
      } else {
        uploadDiv.classList.add('hidden');
        topicsDiv.classList.remove('hidden');
      }
    });
  });
}

async function generateMCQ() {
  const sourceType = document.querySelector('input[name="mcqSource"]:checked').value;
  const questionCount = document.getElementById('questionCount').value;
  const difficulty = document.getElementById('difficultyLevel').value;

  const formData = new FormData();
  formData.append('questionCount', questionCount);
  formData.append('difficulty', difficulty);

  if (sourceType === 'upload') {
    const fileInput = document.getElementById('mcqDocumentUpload');
    if (!fileInput.files[0]) {
      showNotification('Please select a document', 'error');
      return;
    }
    formData.append('document', fileInput.files[0]);
  } else {
    const topics = document.getElementById('topicsInput').value.trim();
    if (!topics) {
      showNotification('Please enter topics', 'error');
      return;
    }
    formData.append('topics', topics);
  }

  try {
    const response = await fetch('/api/smart-mcq/generate', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: formData
    });

    if (response.ok) {
      const data = await response.json();
      currentMCQData = data;
      displayGeneratedMCQ(data);
      showNotification(`${data.questions.length} questions generated!`, 'success');
    } else {
      showNotification('Failed to generate MCQ', 'error');
    }
  } catch (error) {
    console.error('MCQ generation error:', error);
    showNotification('Failed to generate MCQ', 'error');
  }
}

function displayGeneratedMCQ(data) {
  const generatedDiv = document.getElementById('generatedMCQ');
  const questionsDiv = document.getElementById('mcqQuestions');

  questionsDiv.innerHTML = data.questions.map((question, index) => `
    <div class="mcq-question-preview">
      <div class="question-header">
        <span class="question-number">Q${index + 1}</span>
        <span class="question-difficulty difficulty-${question.difficulty}">${question.difficulty}</span>
      </div>
      <div class="question-text">${question.question}</div>
      <div class="question-options">
        ${question.options.map((option, optIndex) => `
          <div class="option-item ${option.isCorrect ? 'correct' : ''}">
            <div class="option-letter">${String.fromCharCode(65 + optIndex)}</div>
            <span>${option.text}</span>
          </div>
        `).join('')}
      </div>
      ${question.explanation ? `<div class="question-explanation"><strong>Explanation:</strong> ${question.explanation}</div>` : ''}
    </div>
  `).join('');

  generatedDiv.classList.remove('hidden');
}

function startQuiz() {
  if (!currentMCQData) return;

  currentQuestionIndex = 0;
  userAnswers = new Array(currentMCQData.questions.length).fill(-1);

  document.getElementById('quizInterface').classList.remove('hidden');
  document.getElementById('mcqQuestions').classList.add('hidden');

  displayCurrentQuestion();
  startQuestionTimer();
}

function displayCurrentQuestion() {
  const question = currentMCQData.questions[currentQuestionIndex];
  const display = document.getElementById('currentQuestionDisplay');

  document.getElementById('currentQuestion').textContent = currentQuestionIndex + 1;
  document.getElementById('totalQuestions').textContent = currentMCQData.questions.length;

  display.innerHTML = `
    <div class="question-header">
      <span class="question-number">Question ${currentQuestionIndex + 1}</span>
      <span class="question-difficulty difficulty-${question.difficulty}">${question.difficulty}</span>
    </div>
    <div class="question-text">${question.question}</div>
    <div class="question-options">
      ${question.options.map((option, optIndex) => `
        <div class="option-item" onclick="selectOption(${optIndex})">
          <div class="option-letter">${String.fromCharCode(65 + optIndex)}</div>
          <span>${option.text}</span>
        </div>
      `).join('')}
    </div>
  `;

  // Update navigation buttons
  document.getElementById('prevQuestionBtn').disabled = currentQuestionIndex === 0;
  document.getElementById('nextQuestionBtn').style.display =
    currentQuestionIndex === currentMCQData.questions.length - 1 ? 'none' : 'block';
  document.getElementById('submitQuizBtn').style.display =
    currentQuestionIndex === currentMCQData.questions.length - 1 ? 'block' : 'none';
}

function selectOption(optionIndex) {
  userAnswers[currentQuestionIndex] = optionIndex;

  // Update UI
  document.querySelectorAll('.option-item').forEach((item, index) => {
    item.classList.remove('selected');
    if (index === optionIndex) {
      item.classList.add('selected');
    }
  });
}

function nextQuestion() {
  if (currentQuestionIndex < currentMCQData.questions.length - 1) {
    currentQuestionIndex++;
    displayCurrentQuestion();
    resetQuestionTimer();
  }
}

function prevQuestion() {
  if (currentQuestionIndex > 0) {
    currentQuestionIndex--;
    displayCurrentQuestion();
    resetQuestionTimer();
  }
}

function startQuestionTimer() {
  const question = currentMCQData.questions[currentQuestionIndex];
  let timeLeft = question.timeLimit || 60;

  const timerDisplay = document.getElementById('questionTimer');

  quizTimer = setInterval(() => {
    timerDisplay.textContent = timeLeft;
    timeLeft--;

    if (timeLeft < 0) {
      clearInterval(quizTimer);
      // Auto-move to next question or submit
      if (currentQuestionIndex < currentMCQData.questions.length - 1) {
        nextQuestion();
      } else {
        submitQuiz();
      }
    }
  }, 1000);
}

function resetQuestionTimer() {
  if (quizTimer) {
    clearInterval(quizTimer);
  }
  startQuestionTimer();
}

async function submitQuiz() {
  if (quizTimer) {
    clearInterval(quizTimer);
  }

  const totalTime = currentMCQData.questions.reduce((sum, q) => sum + (q.timeLimit || 60), 0);

  try {
    const response = await fetch(`/api/smart-mcq/${currentMCQData.mcqId}/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({
        answers: userAnswers,
        timeSpent: totalTime
      })
    });

    if (response.ok) {
      const results = await response.json();
      displayQuizResults(results);
      showNotification(`Quiz completed! +${results.pointsEarned} points`, 'success');
    } else {
      showNotification('Failed to submit quiz', 'error');
    }
  } catch (error) {
    console.error('Quiz submission error:', error);
    showNotification('Failed to submit quiz', 'error');
  }
}

function displayQuizResults(results) {
  document.getElementById('quizInterface').classList.add('hidden');

  const resultsDiv = document.getElementById('quizResults');
  document.getElementById('scorePercentage').textContent = `${Math.round(results.accuracy)}%`;
  document.getElementById('correctAnswers').textContent = `${results.score}/${currentMCQData.questions.length}`;
  document.getElementById('timeTaken').textContent = formatTime(results.totalTime || 0);
  document.getElementById('pointsEarned').textContent = results.pointsEarned;

  // Display detailed results
  const detailedDiv = document.getElementById('detailedResults');
  detailedDiv.innerHTML = results.detailedResults.map((result, index) => {
    const question = currentMCQData.questions[index];
    return `
      <div class="result-item ${result.isCorrect ? 'correct' : 'incorrect'}">
        <h5>Question ${index + 1}: ${result.isCorrect ? 'Correct' : 'Incorrect'}</h5>
        <p><strong>Question:</strong> ${question.question}</p>
        <p><strong>Your Answer:</strong> ${question.options[result.selectedOption]?.text || 'Not answered'}</p>
        <p><strong>Correct Answer:</strong> ${question.options.find(opt => opt.isCorrect)?.text}</p>
        <p><strong>Points:</strong> ${result.pointsEarned}</p>
      </div>
    `;
  }).join('');

  resultsDiv.classList.remove('hidden');
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

// === Smart Todo Functions ===
let currentTodos = [];

function loadTodoData() {
  console.log('Smart Todo loaded');
  loadTodos();
}

async function loadTodos() {
  try {
    const response = await fetch('/api/smart-todo', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      }
    });

    if (response.ok) {
      const data = await response.json();
      currentTodos = data.todos;
      displayTodos(currentTodos);
    } else {
      showNotification('Failed to load todos', 'error');
    }
  } catch (error) {
    console.error('Todo loading error:', error);
    showNotification('Failed to load todos', 'error');
  }
}

function displayTodos(todos) {
  const todoList = document.getElementById('todoList');

  if (todos.length === 0) {
    todoList.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-tasks"></i>
        <h3>No tasks yet</h3>
        <p>Create your first task to get started!</p>
        <button onclick="openTodoModal()" class="btn-primary">Add Task</button>
      </div>
    `;
    return;
  }

  todoList.innerHTML = todos.map(todo => `
    <div class="todo-item ${todo.status} ${todo.priority}" data-id="${todo._id}">
      <div class="todo-header-row">
        <div>
          <div class="todo-title">${todo.title}</div>
          <div class="todo-meta">
            <span><i class="fas fa-tag"></i> ${todo.category}</span>
            <span><i class="fas fa-flag"></i> ${todo.priority}</span>
            ${todo.dueDate ? `<span><i class="fas fa-calendar"></i> ${new Date(todo.dueDate).toLocaleDateString()}</span>` : ''}
          </div>
        </div>
        <div class="todo-actions">
          ${todo.status !== 'completed' ? `
            <button onclick="markTodoComplete('${todo._id}')" class="btn-success">
              <i class="fas fa-check"></i> Complete
            </button>
          ` : ''}
          <button onclick="editTodo('${todo._id}')" class="btn-secondary">
            <i class="fas fa-edit"></i> Edit
          </button>
          <button onclick="deleteTodo('${todo._id}')" class="btn-danger">
            <i class="fas fa-trash"></i> Delete
          </button>
        </div>
      </div>

      ${todo.description ? `<div class="todo-description">${todo.description}</div>` : ''}

      ${todo.targetGoals && todo.targetGoals.length > 0 ? `
        <div class="todo-goals">
          <h5>Progress Goals:</h5>
          ${todo.targetGoals.map((goal, index) => `
            <div class="goal-progress">
              <div class="goal-progress-bar">
                <div class="goal-progress-fill" style="width: ${(goal.currentValue / goal.targetValue) * 100}%"></div>
              </div>
              <div class="goal-text">
                ${goal.description}: ${goal.currentValue}/${goal.targetValue} ${goal.unit}
                ${goal.completed ? '<i class="fas fa-check text-success"></i>' : ''}
              </div>
              ${!goal.completed && todo.status !== 'completed' ? `
                <button onclick="updateGoalProgress('${todo._id}', ${index})" class="btn-sm btn-primary">
                  <i class="fas fa-plus"></i>
                </button>
              ` : ''}
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `).join('');
}

function openTodoModal(todoId = null) {
  const modal = document.getElementById('todoModal');
  const title = document.getElementById('todoModalTitle');
  const form = document.getElementById('todoForm');

  if (todoId) {
    const todo = currentTodos.find(t => t._id === todoId);
    if (todo) {
      title.textContent = 'Edit Task';
      populateTodoForm(todo);
    }
  } else {
    title.textContent = 'Add New Task';
    form.reset();
    resetTargetGoals();
  }

  modal.classList.remove('hidden');
}

function populateTodoForm(todo) {
  document.getElementById('todoTitle').value = todo.title;
  document.getElementById('todoDescription').value = todo.description || '';
  document.getElementById('todoCategory').value = todo.category;
  document.getElementById('todoPriority').value = todo.priority;
  document.getElementById('todoEstimatedTime').value = todo.estimatedTime;
  document.getElementById('todoTags').value = todo.tags?.join(', ') || '';

  if (todo.dueDate) {
    const date = new Date(todo.dueDate);
    document.getElementById('todoDueDate').value = date.toISOString().slice(0, 16);
  }

  // Populate target goals
  const goalsContainer = document.getElementById('targetGoals');
  goalsContainer.innerHTML = '';

  if (todo.targetGoals && todo.targetGoals.length > 0) {
    todo.targetGoals.forEach(goal => {
      addGoalItem(goal.description, goal.targetValue, goal.unit);
    });
  } else {
    addGoalItem();
  }
}

function resetTargetGoals() {
  const goalsContainer = document.getElementById('targetGoals');
  goalsContainer.innerHTML = '';
  addGoalItem();
}

function addGoalItem(description = '', target = '', unit = 'questions') {
  const goalsContainer = document.getElementById('targetGoals');

  const goalDiv = document.createElement('div');
  goalDiv.className = 'goal-item';
  goalDiv.innerHTML = `
    <input type="text" placeholder="Goal description" class="goal-description" value="${description}">
    <input type="number" placeholder="Target" class="goal-target" min="1" value="${target}">
    <select class="goal-unit">
      <option value="questions" ${unit === 'questions' ? 'selected' : ''}>Questions</option>
      <option value="pages" ${unit === 'pages' ? 'selected' : ''}>Pages</option>
      <option value="hours" ${unit === 'hours' ? 'selected' : ''}>Hours</option>
      <option value="topics" ${unit === 'topics' ? 'selected' : ''}>Topics</option>
      <option value="exercises" ${unit === 'exercises' ? 'selected' : ''}>Exercises</option>
    </select>
    <button type="button" class="btn-icon remove-goal" onclick="removeGoalItem(this)">
      <i class="fas fa-times"></i>
    </button>
  `;

  goalsContainer.appendChild(goalDiv);
}

function removeGoalItem(button) {
  button.parentElement.remove();
}

async function saveTodo() {
  const formData = {
    title: document.getElementById('todoTitle').value.trim(),
    description: document.getElementById('todoDescription').value.trim(),
    category: document.getElementById('todoCategory').value,
    priority: document.getElementById('todoPriority').value,
    estimatedTime: parseInt(document.getElementById('todoEstimatedTime').value),
    tags: document.getElementById('todoTags').value.split(',').map(tag => tag.trim()).filter(tag => tag),
    dueDate: document.getElementById('todoDueDate').value || null
  };

  // Collect target goals
  const goalItems = document.querySelectorAll('.goal-item');
  formData.targetGoals = Array.from(goalItems).map(item => {
    const description = item.querySelector('.goal-description').value.trim();
    const targetValue = parseInt(item.querySelector('.goal-target').value);
    const unit = item.querySelector('.goal-unit').value;

    if (description && targetValue > 0) {
      return { description, targetValue, unit };
    }
    return null;
  }).filter(goal => goal !== null);

  if (!formData.title) {
    showNotification('Please enter a task title', 'error');
    return;
  }

  try {
    const response = await fetch('/api/smart-todo', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify(formData)
    });

    if (response.ok) {
      const data = await response.json();
      showNotification('Task created successfully!', 'success');
      closeTodoModal();
      loadTodos();
    } else {
      showNotification('Failed to create task', 'error');
    }
  } catch (error) {
    console.error('Todo creation error:', error);
    showNotification('Failed to create task', 'error');
  }
}

function closeTodoModal() {
  document.getElementById('todoModal').classList.add('hidden');
}

async function markTodoComplete(todoId) {
  try {
    const response = await fetch(`/api/smart-todo/${todoId}/complete`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      }
    });

    if (response.ok) {
      const data = await response.json();
      showNotification(`Task completed! +${data.pointsEarned} points`, 'success');
      loadTodos();

      // Update user stats
      await updateUserStats('points', data.pointsEarned);
      await updateUserStats('tasks_completed', 1);
    } else {
      showNotification('Failed to complete task', 'error');
    }
  } catch (error) {
    console.error('Todo completion error:', error);
    showNotification('Failed to complete task', 'error');
  }
}

async function updateGoalProgress(todoId, goalIndex) {
  const newValue = prompt('Enter new progress value:');
  if (newValue === null || isNaN(newValue)) return;

  try {
    const response = await fetch(`/api/smart-todo/${todoId}/progress`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({
        goalIndex: parseInt(goalIndex),
        newValue: parseInt(newValue)
      })
    });

    if (response.ok) {
      const data = await response.json();
      if (data.goalCompleted) {
        showNotification(`Goal completed! +${data.bonusPointsEarned} bonus points`, 'success');
        await updateUserStats('points', data.bonusPointsEarned);
      }
      loadTodos();
    } else {
      showNotification('Failed to update progress', 'error');
    }
  } catch (error) {
    console.error('Progress update error:', error);
    showNotification('Failed to update progress', 'error');
  }
}

// === Student Connect Functions ===
function loadConnectData() {
  console.log('Student Connect loaded');
  checkEducationalProfile();
}

async function checkEducationalProfile() {
  // Check if user has completed educational profile
  try {
    const response = await fetch('/api/student-connections/profile', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      }
    });

    if (response.ok) {
      const data = await response.json();
      if (data.profile) {
        showStudentSearch();
        loadMyConnections();
      } else {
        showProfileSetup();
      }
    } else {
      showProfileSetup();
    }
  } catch (error) {
    console.error('Profile check error:', error);
    showProfileSetup();
  }
}

function showProfileSetup() {
  document.getElementById('profileSetup').classList.remove('hidden');
  document.getElementById('studentSearch').classList.add('hidden');
  document.getElementById('myConnections').classList.add('hidden');
}

function showStudentSearch() {
  document.getElementById('profileSetup').classList.add('hidden');
  document.getElementById('studentSearch').classList.remove('hidden');
  document.getElementById('myConnections').classList.remove('hidden');
}

async function saveEducationalProfile() {
  const profileData = {
    educationalInfo: {
      institution: {
        type: document.getElementById('institutionType').value,
        name: document.getElementById('institutionName').value,
        location: {
          city: document.getElementById('cityName').value
        }
      },
      course: document.getElementById('courseName').value,
      year: document.getElementById('yearSemester').value,
      branch: document.getElementById('branchName').value
    }
  };

  if (!profileData.educationalInfo.institution.type || !profileData.educationalInfo.institution.name) {
    showNotification('Please fill in required fields', 'error');
    return;
  }

  try {
    const response = await fetch('/api/student-connections/profile', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify(profileData)
    });

    if (response.ok) {
      showNotification('Profile saved successfully!', 'success');
      showStudentSearch();
      loadMyConnections();
    } else {
      showNotification('Failed to save profile', 'error');
    }
  } catch (error) {
    console.error('Profile save error:', error);
    showNotification('Failed to save profile', 'error');
  }
}

async function searchStudents() {
  const institution = document.getElementById('searchInstitution').value.trim();
  const course = document.getElementById('searchCourse').value.trim();
  const location = document.getElementById('searchLocation').value.trim();

  const params = new URLSearchParams();
  if (institution) params.append('institution', institution);
  if (course) params.append('course', course);
  if (location) params.append('location', location);

  try {
    const response = await fetch(`/api/student-connections/search?${params}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      }
    });

    if (response.ok) {
      const data = await response.json();
      displayStudentResults(data.connections);
    } else {
      showNotification('Failed to search students', 'error');
    }
  } catch (error) {
    console.error('Student search error:', error);
    showNotification('Failed to search students', 'error');
  }
}

function displayStudentResults(connections) {
  const resultsDiv = document.getElementById('studentResults');

  if (connections.length === 0) {
    resultsDiv.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-user-friends"></i>
        <h3>No students found</h3>
        <p>Try adjusting your search criteria</p>
      </div>
    `;
    return;
  }

  resultsDiv.innerHTML = connections.map(connection => `
    <div class="student-card">
      <div class="student-avatar">
        ${connection.user.name.charAt(0).toUpperCase()}
      </div>
      <div class="student-info">
        <h4>${connection.user.name}</h4>
        <p><i class="fas fa-university"></i> ${connection.educationalInfo.institution.name}</p>
        <p><i class="fas fa-graduation-cap"></i> ${connection.educationalInfo.course}</p>
        <p><i class="fas fa-calendar"></i> ${connection.educationalInfo.year}</p>
        <p><i class="fas fa-map-marker-alt"></i> ${connection.educationalInfo.institution.location.city}</p>
      </div>
      <button onclick="sendConnectionRequest('${connection.user._id}')" class="btn-primary">
        <i class="fas fa-user-plus"></i> Connect
      </button>
    </div>
  `).join('');
}

async function sendConnectionRequest(targetUserId) {
  try {
    const response = await fetch('/api/student-connections/connect', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({ targetUserId })
    });

    if (response.ok) {
      showNotification('Connection request sent!', 'success');
    } else {
      showNotification('Failed to send connection request', 'error');
    }
  } catch (error) {
    console.error('Connection request error:', error);
    showNotification('Failed to send connection request', 'error');
  }
}

async function loadMyConnections() {
  // Mock implementation - would load actual connections
  const connectionsList = document.getElementById('connectionsList');
  connectionsList.innerHTML = `
    <div class="empty-state">
      <i class="fas fa-user-friends"></i>
      <h3>No connections yet</h3>
      <p>Start connecting with students from your institution</p>
    </div>
  `;
}

// === Contact Functions ===
let currentRatings = {
  overall: 0,
  features: {
    aiAssistant: 0,
    userInterface: 0,
    studyTools: 0,
    community: 0,
    examPrep: 0
  }
};

function loadContactData() {
  console.log('Contact page loaded');
  initializeRatingSystem();
}

function initializeRatingSystem() {
  // Initialize star rating functionality
  document.querySelectorAll('.star-rating').forEach(ratingContainer => {
    const stars = ratingContainer.querySelectorAll('i');
    const ratingType = ratingContainer.dataset.rating;

    stars.forEach((star, index) => {
      star.addEventListener('click', () => {
        const rating = index + 1;
        setRating(ratingType, rating);
        updateStarDisplay(ratingContainer, rating);
      });

      star.addEventListener('mouseenter', () => {
        updateStarDisplay(ratingContainer, index + 1);
      });
    });

    ratingContainer.addEventListener('mouseleave', () => {
      const currentRating = ratingType === 'overall' ?
        currentRatings.overall :
        currentRatings.features[ratingType];
      updateStarDisplay(ratingContainer, currentRating);
    });
  });
}

function setRating(type, rating) {
  if (type === 'overall') {
    currentRatings.overall = rating;
  } else {
    currentRatings.features[type] = rating;
  }
}

function updateStarDisplay(container, rating) {
  const stars = container.querySelectorAll('i');
  stars.forEach((star, index) => {
    if (index < rating) {
      star.classList.add('active');
    } else {
      star.classList.remove('active');
    }
  });
}

async function submitRating() {
  if (currentRatings.overall === 0) {
    showNotification('Please provide an overall rating', 'error');
    return;
  }

  const ratingData = {
    rating: currentRatings,
    feedback: {
      message: document.getElementById('ratingComments').value.trim(),
      category: 'general_feedback'
    }
  };

  try {
    const response = await fetch('/api/contact/rating', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify(ratingData)
    });

    if (response.ok) {
      const data = await response.json();
      showNotification('Thank you for your rating!', 'success');
      closeRatingModal();

      // Reset ratings
      currentRatings = {
        overall: 0,
        features: {
          aiAssistant: 0,
          userInterface: 0,
          studyTools: 0,
          community: 0,
          examPrep: 0
        }
      };

      // Reset star displays
      document.querySelectorAll('.star-rating').forEach(container => {
        updateStarDisplay(container, 0);
      });

      document.getElementById('ratingComments').value = '';
    } else {
      showNotification('Failed to submit rating', 'error');
    }
  } catch (error) {
    console.error('Rating submission error:', error);
    showNotification('Failed to submit rating', 'error');
  }
}

async function submitFeedback() {
  const feedbackData = {
    name: document.getElementById('feedbackName').value.trim(),
    email: document.getElementById('feedbackEmail').value.trim(),
    phone: document.getElementById('feedbackPhone').value.trim(),
    feedback: {
      category: document.getElementById('feedbackCategory').value,
      message: document.getElementById('feedbackMessage').value.trim()
    },
    anonymous: document.getElementById('anonymousFeedback').checked
  };

  if (!feedbackData.name || !feedbackData.email || !feedbackData.feedback.message || !feedbackData.feedback.category) {
    showNotification('Please fill in all required fields', 'error');
    return;
  }

  try {
    const response = await fetch('/api/contact/rating', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(feedbackData)
    });

    if (response.ok) {
      const data = await response.json();
      showNotification('Feedback submitted successfully!', 'success');
      document.getElementById('feedbackForm').reset();
    } else {
      showNotification('Failed to submit feedback', 'error');
    }
  } catch (error) {
    console.error('Feedback submission error:', error);
    showNotification('Failed to submit feedback', 'error');
  }
}

function openRatingModal() {
  document.getElementById('ratingModal').classList.remove('hidden');
}

function closeRatingModal() {
  document.getElementById('ratingModal').classList.add('hidden');
}

// === Enhanced Event Listeners ===

// PDF Q&A Event Listeners
document.getElementById('askQuestionBtn')?.addEventListener('click', askQuestion);
document.getElementById('questionInput')?.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    askQuestion();
  }
});

// Smart MCQ Event Listeners
document.getElementById('generateMCQBtn')?.addEventListener('click', generateMCQ);
document.getElementById('startQuizBtn')?.addEventListener('click', startQuiz);
document.getElementById('previewQuestionsBtn')?.addEventListener('click', () => {
  document.getElementById('mcqQuestions').classList.toggle('hidden');
});
document.getElementById('nextQuestionBtn')?.addEventListener('click', nextQuestion);
document.getElementById('prevQuestionBtn')?.addEventListener('click', prevQuestion);
document.getElementById('submitQuizBtn')?.addEventListener('click', submitQuiz);
document.getElementById('retakeQuizBtn')?.addEventListener('click', () => {
  document.getElementById('quizResults').classList.add('hidden');
  startQuiz();
});
document.getElementById('generateNewMCQBtn')?.addEventListener('click', () => {
  document.getElementById('generatedMCQ').classList.add('hidden');
  document.getElementById('quizResults').classList.add('hidden');
});

// Smart Todo Event Listeners
document.getElementById('addTodoBtn')?.addEventListener('click', () => openTodoModal());
document.getElementById('closeTodoModal')?.addEventListener('click', closeTodoModal);
document.getElementById('cancelTodoBtn')?.addEventListener('click', closeTodoModal);
document.getElementById('saveTodoBtn')?.addEventListener('click', saveTodo);
document.getElementById('addGoalBtn')?.addEventListener('click', () => addGoalItem());

// Todo form submission
document.getElementById('todoForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  saveTodo();
});

// Todo filters
document.getElementById('statusFilter')?.addEventListener('change', filterTodos);
document.getElementById('categoryFilter')?.addEventListener('change', filterTodos);
document.getElementById('priorityFilter')?.addEventListener('change', filterTodos);

function filterTodos() {
  const statusFilter = document.getElementById('statusFilter').value;
  const categoryFilter = document.getElementById('categoryFilter').value;
  const priorityFilter = document.getElementById('priorityFilter').value;

  let filteredTodos = currentTodos;

  if (statusFilter) {
    filteredTodos = filteredTodos.filter(todo => todo.status === statusFilter);
  }

  if (categoryFilter) {
    filteredTodos = filteredTodos.filter(todo => todo.category === categoryFilter);
  }

  if (priorityFilter) {
    filteredTodos = filteredTodos.filter(todo => todo.priority === priorityFilter);
  }

  displayTodos(filteredTodos);
}

// Student Connect Event Listeners
document.getElementById('educationalProfileForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  saveEducationalProfile();
});

document.getElementById('searchStudentsBtn')?.addEventListener('click', searchStudents);

// Contact Event Listeners
document.getElementById('openRatingBtn')?.addEventListener('click', openRatingModal);
document.getElementById('closeRatingModal')?.addEventListener('click', closeRatingModal);
document.getElementById('cancelRatingBtn')?.addEventListener('click', closeRatingModal);

document.getElementById('ratingForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  submitRating();
});

document.getElementById('feedbackForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  submitFeedback();
});

// Enhanced navigation with responsive design
function makeResponsive() {
  const sidebar = document.querySelector('.sidebar');
  const mainContent = document.querySelector('.main-content');
  const navToggle = document.createElement('button');

  navToggle.className = 'nav-toggle';
  navToggle.innerHTML = '<i class="fas fa-bars"></i>';
  navToggle.style.cssText = `
    display: none;
    position: fixed;
    top: 1rem;
    left: 1rem;
    z-index: 1001;
    background: var(--primary-color);
    color: white;
    border: none;
    padding: 0.75rem;
    border-radius: 8px;
    cursor: pointer;
    font-size: 1.2rem;
  `;

  document.body.appendChild(navToggle);

  navToggle.addEventListener('click', () => {
    sidebar.classList.toggle('mobile-open');
  });

  // Close sidebar when clicking outside on mobile
  document.addEventListener('click', (e) => {
    if (window.innerWidth <= 768 &&
        !sidebar.contains(e.target) &&
        !navToggle.contains(e.target) &&
        sidebar.classList.contains('mobile-open')) {
      sidebar.classList.remove('mobile-open');
    }
  });

  // Handle window resize
  window.addEventListener('resize', () => {
    if (window.innerWidth <= 768) {
      navToggle.style.display = 'block';
      sidebar.classList.add('mobile-hidden');
    } else {
      navToggle.style.display = 'none';
      sidebar.classList.remove('mobile-hidden', 'mobile-open');
    }
  });

  // Initial check
  if (window.innerWidth <= 768) {
    navToggle.style.display = 'block';
    sidebar.classList.add('mobile-hidden');
  }
}

// Enhanced notification system
function showNotification(message, type = 'info', duration = 3000) {
  // Remove existing notifications
  const existingNotifications = document.querySelectorAll('.notification');
  existingNotifications.forEach(notif => notif.remove());

  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.innerHTML = `
    <div class="notification-content">
      <i class="fas ${getNotificationIcon(type)}"></i>
      <span>${message}</span>
    </div>
    <button class="notification-close" onclick="this.parentElement.remove()">
      <i class="fas fa-times"></i>
    </button>
  `;

  notification.style.cssText = `
    position: fixed;
    top: 2rem;
    right: 2rem;
    z-index: 10000;
    background: ${getNotificationColor(type)};
    color: white;
    padding: 1rem 1.5rem;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    min-width: 300px;
    max-width: 500px;
    animation: slideInRight 0.3s ease;
    font-weight: 500;
  `;

  document.body.appendChild(notification);

  // Auto remove after duration
  setTimeout(() => {
    if (notification.parentElement) {
      notification.style.animation = 'slideOutRight 0.3s ease';
      setTimeout(() => notification.remove(), 300);
    }
  }, duration);
}

function getNotificationIcon(type) {
  const icons = {
    success: 'fa-check-circle',
    error: 'fa-exclamation-circle',
    warning: 'fa-exclamation-triangle',
    info: 'fa-info-circle'
  };
  return icons[type] || icons.info;
}

function getNotificationColor(type) {
  const colors = {
    success: '#10b981',
    error: '#ef4444',
    warning: '#f59e0b',
    info: '#3b82f6'
  };
  return colors[type] || colors.info;
}

// Add notification animations to CSS
const notificationStyles = `
<style>
@keyframes slideInRight {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

@keyframes slideOutRight {
  from {
    transform: translateX(0);
    opacity: 1;
  }
  to {
    transform: translateX(100%);
    opacity: 0;
  }
}

.notification-content {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.notification-close {
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  padding: 0.25rem;
  border-radius: 4px;
  opacity: 0.8;
  transition: opacity 0.2s;
}

.notification-close:hover {
  opacity: 1;
}

/* Mobile responsive styles */
@media (max-width: 768px) {
  .sidebar {
    transform: translateX(-100%);
    transition: transform 0.3s ease;
  }

  .sidebar.mobile-open {
    transform: translateX(0);
  }

  .main-content {
    margin-left: 0;
    padding: 1rem;
  }

  .notification {
    top: 1rem !important;
    right: 1rem !important;
    left: 1rem !important;
    min-width: auto !important;
    max-width: none !important;
  }

  .dashboard-grid {
    grid-template-columns: 1fr !important;
  }

  .stats-grid {
    grid-template-columns: repeat(2, 1fr) !important;
  }

  .form-row {
    flex-direction: column !important;
  }

  .mcq-controls {
    flex-direction: column !important;
    gap: 0.5rem !important;
  }

  .quiz-header {
    flex-direction: column !important;
    align-items: flex-start !important;
    gap: 1rem !important;
  }

  .results-actions {
    flex-direction: column !important;
  }

  .todo-header {
    flex-direction: column !important;
    align-items: stretch !important;
  }

  .todo-filters {
    flex-direction: column !important;
  }

  .contact-info {
    grid-template-columns: 1fr !important;
  }

  .developers-grid {
    grid-template-columns: 1fr !important;
  }

  .filter-group {
    flex-direction: column !important;
  }

  .student-results {
    grid-template-columns: 1fr !important;
  }
}

/* Enhanced empty state styles */
.empty-state {
  text-align: center;
  padding: 3rem 2rem;
  color: var(--text-secondary);
}

.empty-state i {
  font-size: 4rem;
  color: var(--primary-color);
  margin-bottom: 1rem;
  opacity: 0.5;
}

.empty-state h3 {
  margin-bottom: 0.5rem;
  color: var(--text-primary);
}

.empty-state p {
  margin-bottom: 2rem;
  line-height: 1.6;
}
</style>
`;

// Inject notification styles
document.head.insertAdjacentHTML('beforeend', notificationStyles);

// Initialize responsive design
document.addEventListener('DOMContentLoaded', () => {
  makeResponsive();

  // Initialize all new features
  console.log('StudyMate Enhanced - All features initialized');

  // Auto-load appropriate section based on URL hash
  const hash = window.location.hash.substring(1);
  if (hash && document.querySelector(`[data-section="${hash}"]`)) {
    switchSection(hash);
  }
});

// Enhanced file size formatting
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Enhanced user stats update
async function updateUserStats(statType, value) {
  try {
    const response = await fetch('/api/users/stats', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({ [statType]: value })
    });

    if (response.ok) {
      // Update UI stats if needed
      updateStatsDisplay();
    }
  } catch (error) {
    console.error('Stats update error:', error);
  }
}

// Update stats display in overview
function updateStatsDisplay() {
  // This would update the overview section stats
  if (currentUser) {
    loadOverviewData();
  }
}

// Community utility functions
function formatTimeAgo(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;

  return date.toLocaleDateString();
}

function formatPostType(type) {
  const types = {
    'discussion': 'Discussion',
    'help_request': 'Help Request',
    'knowledge_share': 'Knowledge Share',
    'announcement': 'Announcement'
  };
  return types[type] || 'Discussion';
}

async function togglePostLike(postId) {
  try {
    const response = await fetch(`/api/community/posts/${postId}/like`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      }
    });

    if (response.ok) {
      const data = await response.json();
      const likeBtn = document.querySelector(`[data-post-id="${postId}"] .like-btn`);
      const likeCount = likeBtn.querySelector('.like-count');

      likeBtn.classList.toggle('liked', data.liked);
      likeCount.textContent = data.likeCount;
    } else {
      showNotification('Failed to toggle like', 'error');
    }
  } catch (error) {
    console.error('Toggle like error:', error);
    showNotification('Failed to toggle like', 'error');
  }
}

function toggleComments(postId) {
  const commentsDiv = document.getElementById(`comments-${postId}`);
  commentsDiv.classList.toggle('hidden');
}

async function addComment(postId) {
  const input = document.getElementById(`comment-input-${postId}`);
  const content = input.value.trim();

  if (!content) {
    showNotification('Please enter a comment', 'error');
    return;
  }

  try {
    const response = await fetch(`/api/community/posts/${postId}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      },
      body: JSON.stringify({ content })
    });

    if (response.ok) {
      const data = await response.json();
      input.value = '';

      // Add comment to UI
      const commentsList = document.querySelector(`#comments-${postId} .comments-list`);
      const commentElement = document.createElement('div');
      commentElement.className = 'comment';
      commentElement.innerHTML = `
        <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(data.comment.author.name)}&background=667eea&color=fff" alt="User" class="comment-avatar">
        <div class="comment-content">
          <strong>${data.comment.author.name}</strong>
          <p>${data.comment.content}</p>
          <span class="comment-time">Just now</span>
        </div>
      `;
      commentsList.appendChild(commentElement);

      // Update comment count
      const commentBtn = document.querySelector(`[data-post-id="${postId}"] .comment-btn`);
      commentBtn.innerHTML = `<i class="fas fa-comment"></i> ${data.commentCount}`;

      showNotification('Comment added!', 'success');
    } else {
      showNotification('Failed to add comment', 'error');
    }
  } catch (error) {
    console.error('Add comment error:', error);
    showNotification('Failed to add comment', 'error');
  }
}

function sharePost(postId) {
  // Simple share functionality - copy link to clipboard
  const url = `${window.location.origin}/post/${postId}`;
  navigator.clipboard.writeText(url).then(() => {
    showNotification('Post link copied to clipboard!', 'success');
  }).catch(() => {
    showNotification('Failed to copy link', 'error');
  });
}

async function markAsResolved(postId) {
  try {
    const response = await fetch(`/api/community/posts/${postId}/resolve`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('authToken')}`
      }
    });

    if (response.ok) {
      const resolveBtn = document.querySelector(`[data-post-id="${postId}"] .resolve-btn`);
      resolveBtn.innerHTML = '<i class="fas fa-check"></i> Resolved';
      resolveBtn.disabled = true;
      resolveBtn.classList.add('resolved');

      showNotification('Post marked as resolved!', 'success');

      // Update user stats for helping
      await updateUserStats('help_provided', 1);
    } else {
      showNotification('Failed to mark as resolved', 'error');
    }
  } catch (error) {
    console.error('Mark resolved error:', error);
    showNotification('Failed to mark as resolved', 'error');
  }
}
