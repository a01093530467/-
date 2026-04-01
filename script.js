// script.js

// Initialize Lucide Icons
lucide.createIcons();

function updateLiveTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('ko-KR', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    document.getElementById('live-time').textContent = timeString;
}
setInterval(updateLiveTime, 1000);
updateLiveTime();

// Util to clean markdown symbols and whitespace
const clean = (str) => {
    if (!str) return '';
    return str.replace(/\*\*/g, '').trim();
};

function loadDashboardData() {
    try {
        const text = markdownData; // From data.js
        parseAndRenderCustomUI(text);
        
        document.getElementById('loading').classList.add('hidden');
        document.getElementById('dashboard-grid').classList.remove('hidden');
        document.getElementById('footer-text').classList.remove('hidden');
        lucide.createIcons(); // Reactivate icons for newly injected HTML
        
    } catch (error) {
        console.error('Error loading data:', error);
        document.getElementById('loading').innerHTML = `
            <i data-lucide="alert-circle" class="w-12 h-12 text-red-500 mb-4"></i>
            <p class="text-red-400">오류가 발생했습니다: 데이터를 변환할 수 없습니다.</p>
            <p class="text-sm text-slate-500 mt-2">${error.message}</p>
        `;
        lucide.createIcons();
    }
}

// Complex parser to extract specific rows and turn them into widgets
function parseAndRenderCustomUI(mdText) {
    const lines = mdText.split('\n');
    let currentSection = null;
    let dataMap = {weatherData: [], exchangeData: [], oilData: [], newsData: [], stockData: []};
    let globalDateStr = "2026.04.01"; // Fallback
    
    // Parse
    for (let line of lines) {
        let txt = line.trim();
        if (txt.includes('# ☕')) {
            const m = txt.match(/\((.*?)\)/);
            if (m) globalDateStr = m[1];
            document.getElementById('date-subtitle').textContent = txt.replace(/# ☕ \[(.*?)\]/, '$1').trim();
            document.getElementById('weather-date').textContent = `(${globalDateStr})`;
            continue;
        }
        
        if (txt.includes('1. 오늘의 날씨')) { currentSection = 'weather'; continue; }
        if (txt.includes('2. 글로벌 환율')) { currentSection = 'exchange'; continue; }
        if (txt.includes('3. 글로벌 유가')) { currentSection = 'oil'; continue; }
        if (txt.includes('4. 미-이란 전쟁') || txt.includes('경제 주요 이슈')) { currentSection = 'news'; continue; }
        if (txt.includes('5. 국내 증시')) { currentSection = 'stocks'; continue; }
        if (txt.startsWith('---')) { currentSection = null; continue; }
        
        if (!txt) continue;
        
        // Add to respective arrays
        if (currentSection === 'weather') dataMap.weatherData.push(txt);
        if (currentSection === 'exchange') dataMap.exchangeData.push(txt);
        if (currentSection === 'oil') dataMap.oilData.push(txt);
        if (currentSection === 'news') dataMap.newsData.push(txt);
        if (currentSection === 'stocks') dataMap.stockData.push(txt);
    }

    // --- Weather Widget Builder ---
    let weatherHtml = '';
    let weatherDesc = '';
    dataMap.weatherData.forEach(txt => {
        if (!txt.startsWith('|') && txt.length > 5) {
            weatherDesc += txt + " ";
        } else if (txt.startsWith('|') && !txt.includes('항목')) {
            const cols = txt.split('|').map(c => clean(c));
            if (cols.length >= 4) {
                const label = cols[1];
                const value = cols[2];
                const note = cols[3];
                if (label === ':---') return; // Skip separator
                
                let iconStr = '';
                if(label.includes('기온')) iconStr = '<i data-lucide="thermometer" class="w-8 h-8 text-orange-400"></i>';
                if(label.includes('습도')) iconStr = '<i data-lucide="droplets" class="w-8 h-8 text-blue-400"></i>';
                if(label.includes('자외선')) iconStr = '<i data-lucide="sun-dim" class="w-8 h-8 text-yellow-400"></i>';
                if(label.includes('미세먼지')) iconStr = '<i data-lucide="wind" class="w-8 h-8 text-teal-400"></i>';
                
                weatherHtml += `
                <div class="bg-dark-800/60 p-5 rounded-xl border border-dark-700/50 flex flex-col justify-between">
                    <div class="flex items-center gap-3 mb-3">
                        ${iconStr}
                        <span class="text-slate-400 font-medium">${label}</span>
                    </div>
                    <div class="text-2xl font-bold text-slate-100">${value.replace('최저', '<span class="text-blue-400 text-lg">최저</span>').replace('최고', '<span class="text-red-400 text-lg">최고</span>')}</div>
                    <div class="text-sm text-slate-500 mt-2">${note}</div>
                </div>`;
            }
        }
    });
    document.getElementById('weather-grid').innerHTML = weatherHtml || '<p class="text-slate-500">날씨 데이터를 파싱할 수 없습니다.</p>';
    document.getElementById('weather-desc').textContent = weatherDesc;


    // --- Generic Table to Card Builder (Exchange & Oil) ---
    const renderCards = (dataLines, containerId, iconMap = {}) => {
        let html = '';
        dataLines.forEach(txt => {
            if (txt.startsWith('|') && !txt.includes('항목') && !txt.includes(':---')) {
                const cols = txt.split('|').map(c => clean(c));
                if (cols.length >= 5) {
                    const name = cols[1];
                    const currentPrice = cols[2];
                    const prevPrice = cols[3];
                    const change = cols[4];
                    
                    const isUp = change.includes('▲');
                    const colorClass = isUp ? 'text-red-400' : (change.includes('▼') ? 'text-blue-400' : 'text-slate-300');
                    const bgClass = isUp ? 'bg-red-400/10' : 'bg-blue-400/10';
                    const diffIcon = isUp ? '<i data-lucide="trending-up" class="w-4 h-4"></i>' : '<i data-lucide="trending-down" class="w-4 h-4"></i>';

                    html += `
                    <div class="bg-dark-800/40 p-4 rounded-xl border border-dark-700 flex flex-col justify-between hover:bg-dark-800/60 transition">
                        <div class="text-slate-400 text-sm font-semibold mb-2">${name}</div>
                        <div class="text-2xl font-bold text-slate-100 mb-1">${currentPrice}</div>
                        <div class="flex items-center justify-between mt-2">
                            <span class="text-xs text-slate-500">이전: ${prevPrice}</span>
                            <span class="flex items-center gap-1 text-sm font-bold ${colorClass} ${bgClass} px-2 py-1 rounded-md">
                                ${diffIcon} ${change}
                            </span>
                        </div>
                    </div>`;
                }
            }
        });
        document.getElementById(containerId).innerHTML = html || '<p class="text-slate-500 line-clamp-2">데이터 없음 파싱 실패</p>';
    };

    renderCards(dataMap.exchangeData, 'exchange-grid');
    renderCards(dataMap.oilData, 'oil-grid');


    // --- News Feed Builder ---
    let newsHtml = '';
    dataMap.newsData.forEach(line => {
        if (line.startsWith('*')) {
            // Match exactly: * **[Source] Headline:** Contents
            let str = line.replace(/^\*\s*/, ''); // remove initial bullet
            let parts = str.split(':**');
            if (parts.length >= 2) {
                let headlinePart = parts[0].replace(/\*\*/g, '').trim(); // e.g., "[Reuters] 호르무즈 해협 정상화 논의"
                let source = "News";
                let headline = headlinePart;
                if (headlinePart.startsWith('[')) {
                    let sEnd = headlinePart.indexOf(']');
                    if (sEnd > 0) {
                        source = headlinePart.substring(1, sEnd);
                        headline = headlinePart.substring(sEnd + 1).trim();
                    }
                }
                let body = parts.slice(1).join(':**').trim();
                
                newsHtml += `
                <div class="group border-l-4 border-purple-500 pl-4 py-1">
                    <div class="flex items-center gap-2 mb-1">
                        <span class="text-xs font-bold text-white bg-purple-500/80 px-2 py-0.5 rounded">${source}</span>
                        <h4 class="text-md font-semibold text-slate-200 group-hover:text-purple-300 transition-colors">${headline}</h4>
                    </div>
                    <p class="text-sm text-slate-400 leading-relaxed">${body}</p>
                </div>`;
            }
        }
    });
    document.getElementById('news-list').innerHTML = newsHtml || '<p class="text-slate-500">뉴스 없음</p>';


    // --- Stocks Builder ---
    let stockHtml = '';
    let isStockGroupOpen = false;
    dataMap.stockData.forEach(line => {
        if (line.startsWith('* **') && line.includes('원') === false && (line.includes('코스피') || line.includes('코스닥') || line.includes('KOSPI'))) {
            if (isStockGroupOpen) {
                stockHtml += '</div></div>';
            }
            isStockGroupOpen = true;
            // Market Index: * **코스피 (KOSPI):** **5,326.24** (▲ 5.42%)
            let mStr = line.replace(/\*/g, '').trim();
            // Expected: 코스피 (KOSPI): 5,326.24 (▲ 5.42%)
            let parts = mStr.split(':');
            if(parts.length >= 2) {
                let title = parts[0].trim();
                let vals = parts[1].trim().split('('); // ["5,326.24", "▲ 5.42%)"]
                let idxVal = vals[0].trim();
                let idxChg = vals.length > 1 ? '(' + vals[1] : '';
                
                let isUp = idxChg.includes('▲') || idxChg.includes('+');
                let color = isUp ? 'text-red-400' : 'text-blue-400';

                stockHtml += `
                <div class="bg-dark-800/40 border border-dark-700 p-4 rounded-xl mt-4 first:mt-0">
                    <div class="flex justify-between items-end mb-3 pb-3 border-b border-dark-700">
                        <span class="text-lg font-bold text-slate-300">${title}</span>
                        <div class="text-right">
                            <div class="text-2xl font-bold text-slate-100">${idxVal}</div>
                            <div class="text-sm font-semibold ${color}">${idxChg}</div>
                        </div>
                    </div>
                    <div class="stock-sub-list space-y-2">
                `;
            }
        } else if (line.trim().startsWith('*')) {
            // Individual Stock: * **삼성전자:** **176,700원** (▲ 5.43% 추정) - 외인 매수세 유입
            let mStr = line.replace(/\*/g, '').trim();
            let parts = mStr.split(':');
            if (parts.length >= 2) {
                let name = parts[0].trim();
                let rightSide = parts[1].trim(); // "176,700원 (▲ 5.43% 추정) - 외인 매수세 유입"
                let valueParts = rightSide.split('-');
                let priceAndChg = valueParts[0].trim(); // "176,700원 (▲ 5.43% 추정)"
                let reason = valueParts.length > 1 ? valueParts.slice(1).join('-').trim() : '';
                
                let isUp = priceAndChg.includes('▲') || priceAndChg.includes('+');
                let color = isUp ? 'text-red-400' : 'text-blue-400';

                stockHtml += `
                        <div class="flex justify-between items-center bg-dark-900/50 p-3 rounded-lg border border-dark-700/50">
                            <div>
                                <span class="font-bold text-slate-300">${name}</span>
                                ${reason ? `<p class="text-xs text-slate-500 mt-1 line-clamp-1">${reason}</p>` : ''}
                            </div>
                            <span class="font-bold ${color}">${priceAndChg}</span>
                        </div>
                `;
            }
        }
    });
    if (isStockGroupOpen) {
        stockHtml += '</div></div>';
    }
    
    document.getElementById('stock-list').innerHTML = stockHtml || '<p class="text-slate-500">증시 데이터 파싱 실패</p>';
}

document.addEventListener('DOMContentLoaded', loadDashboardData);
