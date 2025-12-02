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
            console.log('API Response:', data); // Debug log
            
            // Parse response berdasarkan platform
            if (data.result && data.result.length > 0) {
                const videoData = data.result[0];
                
                const qualities = [];
                
                // Parse video qualities - cek berbagai struktur response
                if (videoData.video && Array.isArray(videoData.video) && videoData.video.length > 0) {
                    videoData.video.forEach((vid, index) => {
                        // Cek berbagai format quality label
                        const qualityLabel = vid.quality || vid.label || vid.resolution || vid.ext || `Kualitas ${index + 1}`;
                        const fileSize = vid.size || vid.filesize || vid.file_size;
                        
                        qualities.push({
                            label: qualityLabel,
                            quality: vid.quality || vid.resolution || vid.ext || 'default',
                            size: fileSize ? formatFileSize(fileSize) : 'N/A',
                            url: vid.url || vid.downloadUrl || vid.download_url,
                            format: vid.ext || vid.format || 'mp4',
                            index: index,
                            originalData: vid // Simpan data original untuk referensi
                        });
                    });
                }
                
                // Parse format alternatif (beberapa API menggunakan format berbeda)
                if (videoData.formats && Array.isArray(videoData.formats) && videoData.formats.length > 0) {
                    videoData.formats.forEach((fmt, index) => {
                        const qualityLabel = fmt.quality || fmt.height || fmt.label || `Kualitas ${index + 1}`;
                        qualities.push({
                            label: qualityLabel,
                            quality: fmt.quality || fmt.height || 'default',
                            size: fmt.size ? formatFileSize(fmt.size) : 'N/A',
                            url: fmt.url || fmt.downloadUrl,
                            format: fmt.ext || 'mp4',
                            index: qualities.length,
                            originalData: fmt
                        });
                    });
                }
                
                // Parse audio jika ada
                if (videoData.audio && Array.isArray(videoData.audio) && videoData.audio.length > 0) {
                    videoData.audio.forEach((aud, index) => {
                        qualities.push({
                            label: `Audio ${aud.quality || ''}`.trim() || `Audio ${index + 1}`,
                            quality: 'audio',
                            size: aud.size ? formatFileSize(aud.size) : 'N/A',
                            url: aud.url || aud.downloadUrl,
                            format: aud.ext || 'mp3',
                            isAudio: true,
                            index: qualities.length
                        });
                    });
                }
                
                // Jika tidak ada video/audio, tapi ada URL langsung
                if (qualities.length === 0 && videoData.url) {
                    qualities.push({
                        label: 'Default',
                        quality: 'default',
                        size: videoData.size ? formatFileSize(videoData.size) : 'N/A',
                        url: videoData.url,
                        format: 'mp4',
                        index: 0
                    });
                }
                
                // Jika masih tidak ada, buat default quality dengan URL asli
                if (qualities.length === 0) {
                    qualities.push({
                        label: 'Default',
                        quality: 'default',
                        size: 'N/A',
                        url: url,
                        originalUrl: url,
                        index: 0
                    });
                }
                
                return {
                    title: videoData.title || videoData.meta?.title || oembedData?.title || 'Video',
                    thumbnail: videoData.thumbnail || videoData.meta?.image || videoData.thumb || oembedData?.thumbnail_url || '',
                    duration: videoData.duration || '',
                    platform: platform,
                    qualities: qualities,
                    downloadUrl: qualities[0]?.url || videoData.url || url,
                    originalUrl: url,
                    rawData: videoData // Simpan raw data untuk debugging
                };
            }
        }
    } catch (error) {
        console.error('Error fetching video info:', error);
    }
    
    // Fallback 3: Untuk YouTube, coba fetch info lagi dengan API yang berbeda
    if (platform === 'youtube' && oembedData) {
        // Coba menggunakan API alternatif untuk YouTube
        try {
            // Coba API convert langsung untuk mendapatkan info
            const convertUrl = `https://api.savefrom.net/api/convert?url=${encodeURIComponent(url)}`;
            const convertResponse = await fetch(convertUrl);
            
            if (convertResponse.ok) {
                const convertData = await convertResponse.json();
                console.log('Convert API Response (YouTube):', convertData);
                
                if (convertData.result && convertData.result.length > 0) {
                    const result = convertData.result[0];
                    const qualities = [];
                    
                    if (result.video && Array.isArray(result.video) && result.video.length > 0) {
                        result.video.forEach((vid, index) => {
                            const qualityLabel = vid.quality || vid.resolution || vid.height || `Kualitas ${index + 1}`;
                            qualities.push({
                                label: qualityLabel,
                                quality: vid.quality || vid.resolution || vid.height || 'default',
                                size: vid.size ? formatFileSize(vid.size) : 'N/A',
                                url: vid.url || vid.downloadUrl || vid.download_url,
                                format: vid.ext || 'mp4',
                                index: index
                            });
                        });
                    }
                    
                    if (qualities.length > 0) {
                        return {
                            title: oembedData.title || 'Video',
                            thumbnail: oembedData.thumbnail_url || '',
                            duration: '',
                            platform: platform,
                            qualities: qualities,
                            downloadUrl: qualities[0]?.url,
                            originalUrl: url
                        };
                    }
                }
            }
        } catch (e) {
            console.log('Convert API tidak berhasil, menggunakan fallback');
        }
        
        // Fallback: generate opsi kualitas yang akan di-convert saat download
        const defaultQualities = [
            { label: '1080p HD', quality: '1080p', size: 'N/A', url: null, needsConversion: true, index: 0 },
            { label: '720p HD', quality: '720p', size: 'N/A', url: null, needsConversion: true, index: 1 },
            { label: '480p', quality: '480p', size: 'N/A', url: null, needsConversion: true, index: 2 },
            { label: '360p', quality: '360p', size: 'N/A', url: null, needsConversion: true, index: 3 }
        ];
        
        return {
            title: oembedData.title || 'Video',
            thumbnail: oembedData.thumbnail_url || '',
            duration: '',
            platform: platform,
            qualities: defaultQualities,
            downloadUrl: null,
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
                url: null,
                needsConversion: true,
                originalUrl: url
            }],
            downloadUrl: null,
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
        const originalUrl = currentVideoData.originalUrl || videoUrlInput.value.trim();
        const fileExtension = selectedQuality.format || 'mp4';
        const fileName = `${(currentVideoData.title || 'video').replace(/[^a-z0-9]/gi, '_')}.${fileExtension}`;
        
        console.log('Downloading with quality:', selectedQuality);
        console.log('Original URL:', originalUrl);
        
        // Cek apakah URL sudah valid atau perlu conversion
        let downloadUrl = selectedQuality.url;
        const needsConversion = selectedQuality.needsConversion || 
                               !downloadUrl || 
                               downloadUrl === originalUrl ||
                               downloadUrl.includes('youtube.com') ||
                               downloadUrl.includes('instagram.com') ||
                               downloadUrl.includes('tiktok.com');
        
        if (needsConversion || !downloadUrl) {
            // Gunakan API untuk mendapatkan download link dengan kualitas yang dipilih
            try {
                // Coba menggunakan API convert
                const proxyUrl = `https://api.savefrom.net/api/convert?url=${encodeURIComponent(originalUrl)}`;
                
                console.log('Fetching download URL from API...');
                const response = await fetch(proxyUrl, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json',
                    }
                });
                
                if (response.ok) {
                    const data = await response.json();
                    console.log('Convert API Response:', data);
                    
                    let finalDownloadUrl = null;
                    
                    if (data.result && data.result.length > 0) {
                        const result = data.result[0];
                        
                        // Jika ada array video dengan kualitas
                        if (result.video && Array.isArray(result.video) && result.video.length > 0) {
                            // Cari video dengan kualitas yang dipilih
                            const qualityIndex = selectedQuality.index;
                            const targetQuality = selectedQuality.quality;
                            
                            // Coba match berdasarkan index
                            if (qualityIndex !== undefined && result.video[qualityIndex]) {
                                finalDownloadUrl = result.video[qualityIndex].url || 
                                                  result.video[qualityIndex].downloadUrl ||
                                                  result.video[qualityIndex].download_url;
                            } else {
                                // Coba match berdasarkan quality label
                                const matchingVideo = result.video.find(v => {
                                    const vQuality = v.quality || v.resolution || v.height || '';
                                    return vQuality.includes(targetQuality) || 
                                           targetQuality.includes(vQuality) ||
                                           v.ext === selectedQuality.format;
                                });
                                
                                if (matchingVideo) {
                                    finalDownloadUrl = matchingVideo.url || matchingVideo.downloadUrl || matchingVideo.download_url;
                                } else {
                                    // Ambil yang pertama
                                    finalDownloadUrl = result.video[0].url || result.video[0].downloadUrl || result.video[0].download_url;
                                }
                            }
                        } 
                        // Cek format alternatif
                        else if (result.formats && Array.isArray(result.formats) && result.formats.length > 0) {
                            const matchingFormat = result.formats.find(f => 
                                f.quality === selectedQuality.quality ||
                                f.height === selectedQuality.quality
                            ) || result.formats[0];
                            finalDownloadUrl = matchingFormat.url || matchingFormat.downloadUrl;
                        }
                        // Cek URL langsung
                        else if (result.url) {
                            finalDownloadUrl = result.url;
                        }
                    }
                    
                    if (finalDownloadUrl && finalDownloadUrl.startsWith('http')) {
                        console.log('Found download URL:', finalDownloadUrl);
                        
                        // Coba download langsung dengan fetch untuk memastikan URL valid
                        try {
                            // Test URL dengan HEAD request
                            const testResponse = await fetch(finalDownloadUrl, { method: 'HEAD', mode: 'no-cors' });
                            
                            // Buat link download
                            const link = document.createElement('a');
                            link.href = finalDownloadUrl;
                            link.download = fileName;
                            link.target = '_blank';
                            link.rel = 'noopener noreferrer';
                            
                            // Untuk CORS issues, gunakan window.open
                            if (finalDownloadUrl.includes('savefrom.net') || finalDownloadUrl.includes('youtube')) {
                                window.open(finalDownloadUrl, '_blank');
                            } else {
                                document.body.appendChild(link);
                                link.click();
                                setTimeout(() => {
                                    document.body.removeChild(link);
                                }, 100);
                            }
                            
                            downloadBtn.querySelector('span').textContent = originalBtnText;
                            downloadBtn.disabled = false;
                            return;
                        } catch (linkError) {
                            console.error('Link download error:', linkError);
                            // Fallback: buka di tab baru
                            window.open(finalDownloadUrl, '_blank');
                            downloadBtn.querySelector('span').textContent = originalBtnText;
                            downloadBtn.disabled = false;
                            return;
                        }
                    } else {
                        console.log('No valid download URL found, trying alternative method');
                    }
                }
            } catch (apiError) {
                console.error('API convert error:', apiError);
            }
            
            // Fallback: gunakan service download alternatif
            // Coba menggunakan yt-dlp API atau service lain
            try {
                // Coba menggunakan savefrom.net service page
                const servicePageUrl = `https://savefrom.net/#url=${encodeURIComponent(originalUrl)}`;
                
                // Atau coba API lain
                const alternativeApiUrl = `https://api.savefrom.net/api/convert?url=${encodeURIComponent(originalUrl)}`;
                
                // Buka service page yang akan handle download
                window.open(servicePageUrl, '_blank');
                
                // Show message
                setTimeout(() => {
                    alert('Download dimulai di tab baru. Jika tidak otomatis download, klik tombol download di halaman yang terbuka.');
                }, 500);
            } catch (fallbackError) {
                console.error('Fallback error:', fallbackError);
                showError('Gagal memproses download. Silakan coba lagi atau gunakan service download manual.');
            }
            
            downloadBtn.querySelector('span').textContent = originalBtnText;
            downloadBtn.disabled = false;
        } else {
            // Direct download jika URL sudah valid
            console.log('Using direct download URL:', downloadUrl);
            try {
                const link = document.createElement('a');
                link.href = downloadUrl;
                link.download = fileName;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';
                document.body.appendChild(link);
                link.click();
                
                setTimeout(() => {
                    document.body.removeChild(link);
                }, 100);
                
                downloadBtn.querySelector('span').textContent = originalBtnText;
                downloadBtn.disabled = false;
            } catch (directError) {
                console.error('Direct download error:', directError);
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

