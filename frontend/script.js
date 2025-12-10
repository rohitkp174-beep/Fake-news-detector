document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const analyzeBtn = document.getElementById('analyze-btn');
    const newsText = document.getElementById('news-text');
    const newsUrl = document.getElementById('news-url');
    const resultsSection = document.getElementById('results-section');
    const loadingSection = document.querySelector('.loading-section');
    const themeToggle = document.getElementById('theme-toggle');
    const charCount = document.getElementById('char-count');
    const demoButtons = document.querySelectorAll('.demo-btn');
    const urlPreviewBtn = document.getElementById('url-preview');
    const shareResultsBtn = document.getElementById('share-results');
    const newAnalysisBtn = document.getElementById('new-analysis');
    
    // Chart instances
    let probabilityChart = null;
    let metricsChart = null;
    
    // Demo texts
    const demoTexts = {
        real: `Apple Inc. announced today the release of its latest iPhone model featuring advanced AI capabilities and improved battery life. The new device includes enhanced security features and will be available in stores starting next Friday. Company executives stated that the development focused on user privacy while delivering cutting-edge performance. Industry analysts predict strong consumer demand based on the announced specifications and competitive pricing.`,
        
        fake: `BREAKING: Government officials have confirmed that the recent weather patterns are being controlled by secret HAARP technology! Scientists are hiding the truth about climate manipulation weapons that can create hurricanes and earthquakes. This technology has been used for decades to control populations and create artificial disasters. WAKE UP PEOPLE!!! Share this everywhere before they delete it!`
    };
    
    // Initialize application
    initializeApp();
    
    // Event Listeners
    analyzeBtn.addEventListener('click', analyzeArticle);
    themeToggle.addEventListener('click', toggleTheme);
    newsText.addEventListener('input', updateCharCount);
    urlPreviewBtn.addEventListener('click', previewUrl);
    shareResultsBtn.addEventListener('click', shareResults);
    newAnalysisBtn.addEventListener('click', resetAnalysis);
    
    // Demo buttons
    demoButtons.forEach(button => {
        button.addEventListener('click', function() {
            const type = this.getAttribute('data-text');
            loadDemoText(type);
        });
    });
    
    // Enter key support for textarea
    newsText.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.key === 'Enter') {
            analyzeArticle();
        }
    });
    
    // Functions
    function initializeApp() {
        console.log('Initializing Fake News Detector Pro...');
        initializeTheme();
        updateCharCount();
        checkBackendConnection();
        checkLogo();
    }
    
    function checkLogo() {
        const logo = document.querySelector('.logo');
        if (logo) {
            logo.onerror = function() {
                console.log('Logo image failed to load, using fallback');
                this.style.display = 'none';
                const fallback = document.createElement('div');
                fallback.className = 'logo-fallback';
                fallback.innerHTML = '📰';
                fallback.style.display = 'block';
                fallback.style.fontSize = '60px';
                this.parentNode.insertBefore(fallback, this);
            };
        }
    }
    
    function initializeTheme() {
        try {
            const savedTheme = localStorage.getItem('theme') || 'light';
            setTheme(savedTheme);
            console.log('Theme initialized:', savedTheme);
        } catch (error) {
            console.warn('Theme initialization failed:', error);
            setTheme('light');
        }
    }
    
    function setTheme(theme) {
        try {
            // Set data-theme attribute on document element
            document.documentElement.setAttribute('data-theme', theme);
            
            const icon = themeToggle.querySelector('i');
            const text = themeToggle.querySelector('span');
            
            if (theme === 'dark') {
                icon.className = 'fas fa-sun';
                text.textContent = 'Light Mode';
            } else {
                icon.className = 'fas fa-moon';
                text.textContent = 'Dark Mode';
            }
            
            localStorage.setItem('theme', theme);
            
            // Update charts if they exist
            updateChartsTheme();
            
        } catch (error) {
            console.error('Error setting theme:', error);
        }
    }
    
    function updateChartsTheme() {
        // Update existing charts with new theme
        if (probabilityChart) {
            probabilityChart.destroy();
            probabilityChart = null;
        }
        if (metricsChart) {
            metricsChart.destroy();
            metricsChart = null;
        }
    }
    
    function toggleTheme() {
        try {
            const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            setTheme(newTheme);
            showNotification(`${newTheme === 'dark' ? 'Dark' : 'Light'} mode activated`, 'info');
            console.log('Theme toggled to:', newTheme);
        } catch (error) {
            console.error('Error toggling theme:', error);
        }
    }
    
    function updateCharCount() {
        try {
            const count = newsText.value.length;
            charCount.textContent = count.toLocaleString();
            
            // Update color based on length
            if (count < 50) {
                charCount.style.color = 'var(--danger)';
            } else if (count < 200) {
                charCount.style.color = 'var(--warning)';
            } else {
                charCount.style.color = 'var(--success)';
            }
        } catch (error) {
            console.error('Error updating character count:', error);
        }
    }
    
    function loadDemoText(type) {
        try {
            newsText.value = demoTexts[type];
            updateCharCount();
            newsText.focus();
            
            // Show notification
            showNotification(`Loaded ${type === 'real' ? 'Real News' : 'Fake News'} sample`, 'success');
        } catch (error) {
            console.error('Error loading demo text:', error);
            showNotification('Error loading sample text', 'error');
        }
    }
    
    function previewUrl() {
        const url = newsUrl.value.trim();
        if (!url) {
            showNotification('Please enter a URL first', 'warning');
            return;
        }
        
        if (!isValidUrl(url)) {
            showNotification('Please enter a valid URL', 'error');
            return;
        }
        
        // Open URL in new tab
        window.open(url, '_blank');
    }
    
    function isValidUrl(string) {
        try {
            new URL(string);
            return true;
        } catch (_) {
            return false;
        }
    }
    
    async function checkBackendConnection() {
        try {
            const response = await fetch('http://localhost:5000/health', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            
            if (response.ok) {
                console.log('Backend connection successful');
            } else {
                throw new Error('Backend not responding properly');
            }
        } catch (error) {
            console.warn('Backend connection failed:', error);
            showNotification('Backend server not detected. Using demo mode.', 'warning');
        }
    }
    
    async function analyzeArticle() {
        const text = newsText.value.trim();
        const url = newsUrl.value.trim();
        
        // Validation
        if (!text && !url) {
            showNotification('Please enter either news text or a URL to analyze.', 'error');
            return;
        }
        
        if (text && text.length < 30) {
            showNotification('Please enter at least 30 characters for analysis.', 'warning');
            return;
        }
        
        if (url && !isValidUrl(url)) {
            showNotification('Please enter a valid URL.', 'error');
            return;
        }
        
        try {
            // Show loading section with animation
            showLoadingState();
            
            // Prepare data for API
            const data = {
                text: text,
                url: url
            };
            
            // Call the API
            const analysisResult = await performAnalysis(data);
            
            // Display results
            displayResults(analysisResult);
            
            // Hide loading and show results
            hideLoadingState();
            showResultsSection();
            
            // Track analysis
            trackAnalysis(analysisResult.verdict);
            
        } catch (error) {
            console.error('Analysis error:', error);
            hideLoadingState();
            showNotification('Analysis failed. Please try again.', 'error');
            
            // Fallback to demo results
            showDemoResults(text || url);
        }
    }
    
    async function performAnalysis(data) {
        try {
            const response = await fetch('http://localhost:5000/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return await response.json();
            
        } catch (error) {
            throw new Error('Failed to connect to analysis service');
        }
    }
    
    function showLoadingState() {
        try {
            loadingSection.classList.remove('hidden');
            resultsSection.classList.add('hidden');
            
            // Animate loading steps
            const steps = document.querySelectorAll('.loading-steps .step');
            let currentStep = 0;
            
            const stepInterval = setInterval(() => {
                if (currentStep > 0) {
                    steps[currentStep - 1].classList.remove('active');
                    steps[currentStep - 1].querySelector('i').className = 'fas fa-check';
                }
                
                if (currentStep < steps.length) {
                    steps[currentStep].classList.add('active');
                    steps[currentStep].querySelector('i').className = 'fas fa-spinner fa-spin';
                } else {
                    clearInterval(stepInterval);
                }
                currentStep++;
            }, 800);
            
            // Store interval for cleanup
            window.loadingInterval = stepInterval;
            
        } catch (error) {
            console.error('Error showing loading state:', error);
        }
    }
    
    function hideLoadingState() {
        try {
            loadingSection.classList.add('hidden');
            if (window.loadingInterval) {
                clearInterval(window.loadingInterval);
            }
            
            // Reset loading steps
            const steps = document.querySelectorAll('.loading-steps .step');
            steps.forEach(step => {
                step.classList.remove('active');
                step.querySelector('i').className = 'fas fa-spinner';
            });
            
        } catch (error) {
            console.error('Error hiding loading state:', error);
        }
    }
    
    function showResultsSection() {
        try {
            resultsSection.classList.remove('hidden');
            // Smooth scroll to results
            setTimeout(() => {
                resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 100);
        } catch (error) {
            console.error('Error showing results section:', error);
        }
    }
    
    function displayResults(data) {
        try {
            // Update verdict
            updateVerdict(data.verdict, data.confidence);
            
            // Update confidence meter
            updateConfidenceMeter(data.confidence, data.verdict);
            
            // Update analysis details
            updateAnalysisDetails(data.details);
            
            // Create charts
            createProbabilityChart(data.probabilities);
            createMetricsChart(data.metrics);
            
        } catch (error) {
            console.error('Error displaying results:', error);
            throw error;
        }
    }
    
    function updateVerdict(verdict, confidence) {
        const verdictElement = document.getElementById('verdict');
        const explanationElement = document.getElementById('verdict-explanation');
        
        verdictElement.textContent = verdict;
        verdictElement.className = 'verdict ' + (verdict === 'Real News' ? 'real' : 'fake');
        
        // Add explanation based on confidence
        let explanation = '';
        if (confidence > 0.8) {
            explanation = 'High confidence in this assessment based on strong indicators.';
        } else if (confidence > 0.6) {
            explanation = 'Moderate confidence. Consider verifying with additional sources.';
        } else {
            explanation = 'Low confidence. Further verification recommended.';
        }
        
        explanationElement.textContent = explanation;
    }
    
    function updateConfidenceMeter(confidence, verdict) {
        const confidenceBar = document.getElementById('confidence-bar');
        const confidenceValue = document.getElementById('confidence-value');
        const confidencePercent = Math.round(confidence * 100);
        
        confidenceBar.style.width = `${confidencePercent}%`;
        confidenceBar.className = 'meter-fill ' + (verdict === 'Real News' ? 'real' : 'fake');
        confidenceValue.textContent = `${confidencePercent}%`;
    }
    
    function updateAnalysisDetails(details) {
        const analysisDetails = document.getElementById('analysis-details');
        
        analysisDetails.innerHTML = `
            <div class="detail-item">
                <span class="detail-label">
                    <i class="fas fa-source"></i>
                    Source Reliability
                </span>
                <span class="detail-value">${details.source_reliability}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">
                    <i class="fas fa-language"></i>
                    Language Analysis
                </span>
                <span class="detail-value">${details.language_analysis}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">
                    <i class="fas fa-check-double"></i>
                    Factual Consistency
                </span>
                <span class="detail-value">${details.factual_consistency}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">
                    <i class="fas fa-balance-scale"></i>
                    Bias Detection
                </span>
                <span class="detail-value">${details.bias_detection}</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">
                    <i class="fas fa-certificate"></i>
                    Certainty Level
                </span>
                <span class="detail-value">${details.certainty_level}</span>
            </div>
        `;
    }
    
    function createProbabilityChart(probabilities) {
        try {
            const ctx = document.getElementById('probability-chart').getContext('2d');
            
            // Destroy previous chart if exists
            if (probabilityChart) {
                probabilityChart.destroy();
            }
            
            // Get current theme for chart colors
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            const textColor = isDark ? '#e2e8f0' : '#333333';
            
            probabilityChart = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: ['Real News', 'Fake News'],
                    datasets: [{
                        data: [probabilities.real * 100, probabilities.fake * 100],
                        backgroundColor: [
                            'rgba(40, 167, 69, 0.8)',
                            'rgba(220, 53, 69, 0.8)'
                        ],
                        borderColor: [
                            'rgba(40, 167, 69, 1)',
                            'rgba(220, 53, 69, 1)'
                        ],
                        borderWidth: 2,
                        hoverOffset: 15
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                padding: 20,
                                usePointStyle: true,
                                font: {
                                    size: 12
                                },
                                color: textColor
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return `${context.label}: ${context.raw.toFixed(1)}%`;
                                }
                            }
                        }
                    },
                    cutout: '60%',
                    animation: {
                        animateScale: true,
                        animateRotate: true
                    }
                }
            });
        } catch (error) {
            console.error('Error creating probability chart:', error);
        }
    }
    
    function createMetricsChart(metrics) {
        try {
            const ctx = document.getElementById('metrics-chart').getContext('2d');
            
            // Destroy previous chart if exists
            if (metricsChart) {
                metricsChart.destroy();
            }
            
            // Get current theme for chart colors
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            const textColor = isDark ? '#e2e8f0' : '#333333';
            const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
            
            metricsChart = new Chart(ctx, {
                type: 'radar',
                data: {
                    labels: ['Source Reliability', 'Factual Consistency', 'Language Analysis', 'Bias Detection', 'Emotional Tone'],
                    datasets: [{
                        label: 'Article Metrics',
                        data: [
                            metrics.source_reliability,
                            metrics.factual_consistency,
                            metrics.language_analysis,
                            metrics.bias_detection,
                            metrics.emotional_tone
                        ],
                        backgroundColor: 'rgba(24, 90, 219, 0.2)',
                        borderColor: 'rgba(24, 90, 219, 1)',
                        borderWidth: 2,
                        pointBackgroundColor: 'rgba(24, 90, 219, 1)',
                        pointBorderColor: '#fff',
                        pointHoverBackgroundColor: '#fff',
                        pointHoverBorderColor: 'rgba(24, 90, 219, 1)'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        r: {
                            angleLines: {
                                display: true,
                                color: gridColor
                            },
                            grid: {
                                color: gridColor
                            },
                            pointLabels: {
                                font: {
                                    size: 11
                                },
                                color: textColor
                            },
                            suggestedMin: 0,
                            suggestedMax: 100,
                            ticks: {
                                stepSize: 20,
                                backdropColor: 'transparent',
                                color: textColor
                            }
                        }
                    },
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    animation: {
                        duration: 2000,
                        easing: 'easeOutQuart'
                    }
                }
            });
        } catch (error) {
            console.error('Error creating metrics chart:', error);
        }
    }
    
    function showDemoResults(input) {
        // Generate demo results when backend is unavailable
        const isLikelyReal = input.length > 100 && !input.includes('!!!') && !input.toUpperCase().includes('BREAKING');
        
        const demoData = {
            verdict: isLikelyReal ? 'Real News' : 'Fake News',
            confidence: isLikelyReal ? 0.78 : 0.82,
            probabilities: {
                real: isLikelyReal ? 0.78 : 0.18,
                fake: isLikelyReal ? 0.22 : 0.82
            },
            details: {
                source_reliability: isLikelyReal ? 'High - Content appears credible' : 'Questionable - Unverified sources',
                language_analysis: isLikelyReal ? 'Neutral and factual' : 'Emotional and sensational',
                factual_consistency: isLikelyReal ? 'High consistency detected' : 'Potential inconsistencies',
                bias_detection: isLikelyReal ? 'Minimal bias' : 'Significant bias detected',
                certainty_level: 'moderate'
            },
            metrics: {
                source_reliability: isLikelyReal ? 75 : 25,
                factual_consistency: isLikelyReal ? 80 : 30,
                language_analysis: isLikelyReal ? 85 : 40,
                bias_detection: isLikelyReal ? 90 : 35,
                emotional_tone: isLikelyReal ? 20 : 70
            }
        };
        
        displayResults(demoData);
        showResultsSection();
        showNotification('Demo results shown (Backend unavailable)', 'info');
    }
    
    function shareResults() {
        const verdict = document.getElementById('verdict').textContent;
        const confidence = document.getElementById('confidence-value').textContent;
        
        const shareText = `Fake News Detector Pro Analysis:\nVerdict: ${verdict}\nConfidence: ${confidence}\n\nAnalyzed at: ${new Date().toLocaleString()}`;
        
        if (navigator.share) {
            navigator.share({
                title: 'Fake News Detection Results',
                text: shareText,
                url: window.location.href
            }).catch(error => {
                console.log('Error sharing:', error);
                copyToClipboard(shareText);
            });
        } else {
            copyToClipboard(shareText);
        }
    }
    
    function copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            showNotification('Results copied to clipboard!', 'success');
        }).catch(err => {
            console.error('Failed to copy: ', err);
            showNotification('Failed to copy results', 'error');
        });
    }
    
    function resetAnalysis() {
        try {
            newsText.value = '';
            newsUrl.value = '';
            updateCharCount();
            resultsSection.classList.add('hidden');
            
            // Scroll to input section
            document.querySelector('.input-section').scrollIntoView({ 
                behavior: 'smooth' 
            });
            
            showNotification('Ready for new analysis', 'info');
            
        } catch (error) {
            console.error('Error resetting analysis:', error);
        }
    }
    
    function trackAnalysis(verdict) {
        // In a real application, you would send this to analytics
        console.log(`Analysis completed: ${verdict}`);
    }
    
    function showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notif => notif.remove());
        
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${getNotificationIcon(type)}"></i>
                <span>${message}</span>
            </div>
            <button class="notification-close">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        document.body.appendChild(notification);
        
        // Add close functionality
        notification.querySelector('.notification-close').addEventListener('click', () => {
            notification.remove();
        });
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOutRight 0.3s ease';
                setTimeout(() => notification.remove(), 300);
            }
        }, 5000);
    }
    
    function getNotificationIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }
    
    console.log('Fake News Detector Pro initialized successfully!');
});