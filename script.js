// API Configuration - menggunakan API service publik
const API_CONFIG = {
    youtube: {
        // Menggunakan API publik untuk YouTube
        infoUrl: 'https://www.youtube.com/oembed?url=',
        downloadUrl: 'https://api.savefrom.net/api/convert'
    },
    instagram: {
        infoUrl: 'https://api.instagram.com/oembed/?url=',
        downloadUrl: 'https://api.savefrom.net/api/convert'
    },
    tiktok: {
        infoUrl: 'https://www.tiktok.com/oembed?url=',
        downloadUrl: 'https://api.savefrom.net/api/convert'
    }
};

// State management
let currentVideoData = null;
let selectedQuality = null;

// DOM Elements
const videoUrlInput = document.getElementById('videoUrl');
const fetchBtn = document.getElementById('fetchBtn');
const loadingSection = document.getElementById('loadingSection');
const errorSection = document.getElementById('errorSection');
const errorMessage = document.getElementById('errorMessage');
const videoSection = document.getElementById('videoSection');
const videoThumbnail = document.getElementById('videoThumbnail');
const videoTitle = document.getElementById('videoTitle');
const videoDuration = document.getElementById('videoDuration');
const videoPlatform = document.getElementById('videoPlatform');
const qualityOptions = document.getElementById('qualityOptions');
const downloadBtn = document.getElementById('downloadBtn');

// Event Listeners
fetchBtn.addEventListener('click', handleFetchVideo);
videoUrlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleFetchVideo();
    }
});
downloadBtn.addEventListener('click', handleDownload);

// Detect platform from URL
function detectPlatform(url) {
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
        return 'youtube';
    } else if (url.includes('instagram.com')) {
        return 'instagram';
    } else if (url.includes('tiktok.com')) {
        return 'tiktok';
    }
    return null;
}

// Validate URL
function validateUrl(url) {
    try {
        new URL(url);
        return true;
    } catch {
        return false;
    }
}

// Show loading state
function showLoading() {
    loadingSection.classList.remove('hidden');
    errorSection.classList.add('hidden');
    videoSection.classList.add('hidden');
    fetchBtn.disabled = true;
    fetchBtn.querySelector('.btn-text').textContent = 'Memproses...';
}

// Hide loading state
function hideLoading() {
    loadingSection.classList.add('hidden');
    fetchBtn.disabled = false;
    fetchBtn.querySelector('.btn-text').textContent = 'Cari Video';
}

// Show error
function showError(message) {
    errorSection.classList.remove('hidden');
    videoSection.classList.add('hidden');
    errorMessage.textContent = message;
    hideLoading();
}

// Show video info
function showVideoInfo(data) {
    videoSection.classList.remove('hidden');
    errorSection.classList.add('hidden');
    
    videoThumbnail.src = data.thumbnail || '';
    videoThumbnail.alt = data.title || 'Video Thumbnail';
    videoTitle.textContent = data.title || 'Video Tanpa Judul';
    videoDuration.textContent = data.duration ? `Durasi: ${data.duration}` : '';
    
    // Set platform badge
    videoPlatform.textContent = data.platform.toUpperCase();
    videoPlatform.className = `video-platform ${data.platform}`;
    
    // Generate quality options
    generateQualityOptions(data.qualities || []);
    
    currentVideoData = data;
    
    // Ensure download button is ready
    if (selectedQuality) {
        downloadBtn.disabled = false;
        downloadBtn.style.opacity = '1';
        downloadBtn.style.cursor = 'pointer';
    }
    
    hideLoading();
}

// Generate quality options
function generateQualityOptions(qualities) {
    qualityOptions.innerHTML = '';
    selectedQuality = null;
    downloadBtn.disabled = true;
    
    if (qualities.length === 0) {
        // Default quality jika tidak ada info kualitas
        const defaultQuality = {
            label: 'Default',
            quality: 'default',
            size: 'N/A',
            url: currentVideoData.downloadUrl || currentVideoData.originalUrl
        };
        qualities = [defaultQuality];
    }
    
    qualities.forEach((quality, index) => {
        const option = document.createElement('div');
        option.className = 'quality-option';
        option.dataset.qualityIndex = index;
        
        if (index === 0) {
            option.classList.add('selected');
            selectedQuality = quality;
            downloadBtn.disabled = false;
        }
        
        option.innerHTML = `
            <div class="quality-label">${quality.label}</div>
            <div class="quality-info">${quality.size || 'N/A'}</div>
        `;
        
        option.addEventListener('click', () => {
            // Remove selected class from all options
            document.querySelectorAll('.quality-option').forEach(opt => {
                opt.classList.remove('selected');
            });
            
            // Add selected class to clicked option
            option.classList.add('selected');
            
            // Update selected quality dengan data lengkap
            selectedQuality = {
                ...quality,
                label: quality.label,
                quality: quality.quality,
                size: quality.size,
                url: quality.url || currentVideoData.downloadUrl || currentVideoData.originalUrl,
                format: quality.format,
                index: quality.index
            };
            
            // Enable download button
            downloadBtn.disabled = false;
            
            // Visual feedback
            downloadBtn.disabled = false;
            downloadBtn.style.opacity = '1';
            downloadBtn.style.cursor = 'pointer';
            
            // Show brief animation on quality option
            option.style.transform = 'scale(0.95)';
            setTimeout(() => {
                option.style.transform = '';
            }, 150);
            
            console.log('Quality selected:', selectedQuality);
        });
        
        qualityOptions.appendChild(option);
    });
    
    // Ensure download button is enabled if we have at least one quality
    if (qualities.length > 0 && selectedQuality) {
        downloadBtn.disabled = false;
        downloadBtn.style.opacity = '1';
        downloadBtn.style.cursor = 'pointer';
    } else {
        downloadBtn.disabled = true;
        downloadBtn.style.opacity = '0.5';
        downloadBtn.style.cursor = 'not-allowed';
    }
}

// Fetch video info using alternative API
async function fetchVideoInfo(url, platform) {
    // Fallback 1: Menggunakan oEmbed API untuk mendapatkan info dasar (thumbnail, title)
    let oembedData = null;
    try {
        const oembedUrl = getOEmbedUrl(url, platform);
        const oembedResponse = await fetch(oembedUrl);
        if (oembedResponse.ok) {
            oembedData = await oembedResponse.json();
        }
    } catch (e) {
        console.log('oEmbed API tidak tersedia, menggunakan fallback');
    }
    
    // Fallback 2: Menggunakan API publik untuk download info dengan kualitas
    try {
        // Menggunakan API alternatif yang lebih reliable
        const apiUrl = `https://api.savefrom.net/api/info?url=${encodeURIComponent(url)}`;
        
        const response = await fetch(apiUrl, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            
            // Parse response berdasarkan platform
            if (data.result && data.result.length > 0) {
                const videoData = data.result[0];
                
                const qualities = [];
                
                // Parse video qualities
                if (videoData.video && videoData.video.length > 0) {
                    videoData.video.forEach((vid, index) => {
                        const qualityLabel = vid.quality || vid.ext || `Kualitas ${index + 1}`;
                        qualities.push({
                            label: qualityLabel,
                            quality: vid.quality || vid.ext || 'default',
                            size: vid.size ? formatFileSize(vid.size) : 'N/A',
                            url: vid.url || vid.downloadUrl,
                            format: vid.ext || 'mp4',
                            index: index
                        });
                    });
                }
                
                // Parse audio jika ada (untuk YouTube biasanya ada audio terpisah)
                if (videoData.audio && videoData.audio.length > 0) {
                    videoData.audio.forEach((aud, index) => {
                        qualities.push({
                            label: `Audio ${aud.quality || ''}`.trim() || `Audio ${index + 1}`,
                            quality: 'audio',
                            size: aud.size ? formatFileSize(aud.size) : 'N/A',
                            url: aud.url || aud.downloadUrl,
                            format: aud.ext || 'mp3',
                            isAudio: true
                        });
                    });
                }
                
                // Jika tidak ada video/audio, gunakan URL default
                if (qualities.length === 0 && videoData.url) {
                    qualities.push({
                        label: 'Default',
                        quality: 'default',
                        size: 'N/A',
                        url: videoData.url
                    });
                }
                
                // Jika masih tidak ada, buat default quality
                if (qualities.length === 0) {
                    qualities.push({
                        label: 'Default',
                        quality: 'default',
                        size: 'N/A',
                        url: url,
                        originalUrl: url
                    });
                }
                
                return {
                    title: videoData.title || videoData.meta?.title || oembedData?.title || 'Video',
                    thumbnail: videoData.thumbnail || videoData.meta?.image || oembedData?.thumbnail_url || '',
                    duration: videoData.duration || '',
                    platform: platform,
                    qualities: qualities,
                    downloadUrl: qualities[0]?.url || videoData.url || url,
                    originalUrl: url
                };
            }
        }
    } catch (error) {
        console.error('Error fetching video info:', error);
    }
    
    // Fallback 3: Untuk YouTube, coba generate beberapa opsi kualitas default
    if (platform === 'youtube' && oembedData) {
        const defaultQualities = [
            { label: '1080p HD', quality: '1080p', size: 'N/A', url: url },
            { label: '720p HD', quality: '720p', size: 'N/A', url: url },
            { label: '480p', quality: '480p', size: 'N/A', url: url },
            { label: '360p', quality: '360p', size: 'N/A', url: url }
        ];
        
        return {
            title: oembedData.title || 'Video',
            thumbnail: oembedData.thumbnail_url || '',
            duration: '',
            platform: platform,
            qualities: defaultQualities,
            downloadUrl: url,
            originalUrl: url
        };
    }
    
    // Fallback 4: Hanya menggunakan oEmbed data jika tersedia
    if (oembedData) {
        return {
            title: oembedData.title || 'Video',
            thumbnail: oembedData.thumbnail_url || '',
            duration: '',
            platform: platform,
            qualities: [{
                label: 'Default',
                quality: 'default',
                size: 'N/A',
                url: url,
                originalUrl: url
            }],
            downloadUrl: url,
            originalUrl: url
        };
    }
    
    // Fallback 5: Minimal info dengan URL asli
    throw new Error('Tidak dapat mengambil informasi video. Pastikan URL valid dan coba lagi.');
}

// Get OEmbed URL
function getOEmbedUrl(url, platform) {
    switch (platform) {
        case 'youtube':
            return `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`;
        case 'instagram':
            return `https://api.instagram.com/oembed/?url=${encodeURIComponent(url)}`;
        case 'tiktok':
            return `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`;
        default:
            return '';
    }
}

// Format file size
function formatFileSize(bytes) {
    if (!bytes || bytes === 0) return 'N/A';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Handle fetch video
async function handleFetchVideo() {
    const url = videoUrlInput.value.trim();
    
    if (!url) {
        showError('Silakan masukkan URL video');
        return;
    }
    
    if (!validateUrl(url)) {
        showError('URL tidak valid. Pastikan URL lengkap dan benar.');
        return;
    }
    
    const platform = detectPlatform(url);
    if (!platform) {
        showError('Platform tidak didukung. Gunakan URL dari YouTube, Instagram, atau TikTok.');
        return;
    }
    
    showLoading();
    
    try {
        const videoData = await fetchVideoInfo(url, platform);
        showVideoInfo(videoData);
    } catch (error) {
        showError(error.message || 'Terjadi kesalahan saat memproses video');
    }
}

// Handle download
async function handleDownload() {
    if (!selectedQuality || !currentVideoData) {
        showError('Silakan pilih kualitas video terlebih dahulu');
        return;
    }
    
    // Disable button dan show loading
    downloadBtn.disabled = true;
    const originalBtnText = downloadBtn.querySelector('span').textContent;
    downloadBtn.querySelector('span').textContent = 'Memproses Download...';
    
    try {
        const downloadUrl = selectedQuality.url || currentVideoData.downloadUrl;
        const originalUrl = currentVideoData.originalUrl || videoUrlInput.value.trim();
        const fileExtension = selectedQuality.format || 'mp4';
        const fileName = `${(currentVideoData.title || 'video').replace(/[^a-z0-9]/gi, '_')}.${fileExtension}`;
        
        if (!downloadUrl) {
            throw new Error('URL download tidak tersedia');
        }
        
        console.log('Downloading with quality:', selectedQuality);
        console.log('Download URL:', downloadUrl);
        
        // Jika URL adalah URL asli (belum di-convert), gunakan API untuk convert
        if (downloadUrl === originalUrl || !downloadUrl.startsWith('http') || downloadUrl.includes('youtube.com') || downloadUrl.includes('instagram.com') || downloadUrl.includes('tiktok.com')) {
            // Gunakan API untuk mendapatkan download link dengan kualitas yang dipilih
            try {
                // Coba menggunakan API convert dengan parameter kualitas
                const proxyUrl = `https://api.savefrom.net/api/convert?url=${encodeURIComponent(originalUrl)}`;
                
                const response = await fetch(proxyUrl, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json',
                    }
                });
                
                if (response.ok) {
                    const data = await response.json();
                    
                    // Cari URL dengan kualitas yang sesuai
                    let finalDownloadUrl = null;
                    
                    if (data.result && data.result.length > 0) {
                        const result = data.result[0];
                        
                        // Jika ada array video dengan kualitas
                        if (result.video && result.video.length > 0) {
                            // Cari video dengan kualitas yang dipilih
                            const qualityIndex = selectedQuality.index;
                            if (qualityIndex !== undefined && result.video[qualityIndex]) {
                                finalDownloadUrl = result.video[qualityIndex].url || result.video[qualityIndex].downloadUrl;
                            } else {
                                // Ambil yang pertama atau sesuai kualitas
                                const matchingVideo = result.video.find(v => 
                                    v.quality === selectedQuality.quality || 
                                    v.ext === selectedQuality.format
                                ) || result.video[0];
                                finalDownloadUrl = matchingVideo.url || matchingVideo.downloadUrl;
                            }
                        } else if (result.url) {
                            finalDownloadUrl = result.url;
                        }
                    }
                    
                    if (finalDownloadUrl) {
                        // Download langsung
                        const link = document.createElement('a');
                        link.href = finalDownloadUrl;
                        link.download = fileName;
                        link.target = '_blank';
                        link.rel = 'noopener noreferrer';
                        document.body.appendChild(link);
                        link.click();
                        document.body.removeChild(link);
                        
                        // Reset button
                        downloadBtn.querySelector('span').textContent = originalBtnText;
                        downloadBtn.disabled = false;
                        return;
                    }
                }
            } catch (apiError) {
                console.error('API convert error:', apiError);
            }
            
            // Fallback: buka URL di tab baru untuk download manual
            window.open(originalUrl, '_blank');
            downloadBtn.querySelector('span').textContent = originalBtnText;
            downloadBtn.disabled = false;
        } else {
            // Direct download jika URL sudah valid
            try {
                const link = document.createElement('a');
                link.href = downloadUrl;
                link.download = fileName;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                document.body.appendChild(link);
                link.click();
                
                // Tunggu sebentar sebelum remove element
                setTimeout(() => {
                    document.body.removeChild(link);
                }, 100);
                
                downloadBtn.querySelector('span').textContent = originalBtnText;
                downloadBtn.disabled = false;
            } catch (directError) {
                // Jika direct download gagal, buka di tab baru
                window.open(downloadUrl, '_blank');
                downloadBtn.querySelector('span').textContent = originalBtnText;
                downloadBtn.disabled = false;
            }
        }
    } catch (error) {
        showError('Terjadi kesalahan saat mengunduh video: ' + error.message);
        console.error('Download error:', error);
        downloadBtn.querySelector('span').textContent = originalBtnText;
        downloadBtn.disabled = false;
    }
}

// Initialize
videoUrlInput.focus();

