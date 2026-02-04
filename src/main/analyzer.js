import fs from 'fs'
import path from 'path'

export function runAnalysis(config, targetTable) {
    // const FILE_PATH = path.join("C:/Users/e023/OneDrive/Desktop", config.fileName);
    const FILE_PATH = path.join("C:/Work/analyze_bot", config.fileName);

    const targetHand = config.targetHand || 8; // 默认第 8 手

    if (!fs.existsSync(FILE_PATH)) {
        throw new Error(`文件不存在: ${FILE_PATH}`);
    }

    const content = fs.readFileSync(FILE_PATH, 'utf8');
    const records = content.split(/\[\d{2}\/\d{2}\/\d{4}/);

    const timeToSeconds = (timeStr) => {
        const [hrs, mins, secs] = timeStr.split(':').map(Number);
        return hrs * 3600 + mins * 60 + (secs || 0);
    };

    const parseTimeTo24H = (timeStr, period) => {
        let [hrs, mins, secs] = timeStr.split(':').map(Number);
        if (period.toLowerCase() === 'pm' && hrs < 12) hrs += 12;
        if (period.toLowerCase() === 'am' && hrs === 12) hrs = 0;
        return hrs * 3600 + mins * 60 + secs;
    };

    const startSec = timeToSeconds(config.startTime);
    const endSec = timeToSeconds(config.endTime);

    const tableHistory = new Map();

    records.forEach((record) => {
        if (!record.trim()) return;
        const fullRecord = "[03/02/2026" + record;
        const timeMatch = fullRecord.match(/(\d{1,2}:\d{2}:\d{2})\s*(am|pm)/i);
        // const tableMatch = fullRecord.match(/Table:\s*(\w+)/i);
        const tableMatch = fullRecord.match(/Table:\s*(\w+)\s*\((.*?)\)/i);
        const statsMatch = fullRecord.match(/Stats:\s*("?\[.*\]"?)/);

        if (timeMatch && tableMatch && statsMatch) {
            const tableId = tableMatch[1];
            const tableName = tableMatch[2];
            const timeStr = `${timeMatch[1]} ${timeMatch[2]}`;
            const currentSec = parseTimeTo24H(timeMatch[1], timeMatch[2]);

            if (currentSec < startSec || currentSec > endSec) return;

            try {
                let rawStats = statsMatch[1];
                if (rawStats.startsWith('"') && rawStats.endsWith('"')) {
                    rawStats = JSON.parse(rawStats);
                }
                const gameData = typeof rawStats === 'string' ? JSON.parse(rawStats) : rawStats;

                if (Array.isArray(gameData)) {
                    if (!tableHistory.has(tableId)) {
                        tableHistory.set(tableId, { name: tableName, history: [] });
                    }
                    tableHistory.get(tableId).history.push({ timeStr, gameData });
                }
            } catch (e) { }
        }
    });

    let summary = { Player: 0, Banker: 0, Tie: 0 };
    let tableResults = [];

    const sortedTables = Array.from(tableHistory.keys()).sort();

    sortedTables.forEach(tableId => {
        const tableInfo = tableHistory.get(tableId);
        const history = tableInfo.history;
        let handData = null;
        let finalTimeStr = '';
        let isBacktracked = false;

        for (let i = history.length - 1; i >= 0; i--) {
            const record = history[i];
            const allResults = [];

            record.gameData.forEach(column => {
                column.forEach(item => {
                    if (item === "---") return;
                    const winner = item.charAt(0);
                    const tieCount = parseInt(item.charAt(2)) || 0;
                    allResults.push({
                        type: winner === 'P' ? 'Player' : (winner === 'B' ? 'Banker' : 'Tie'),
                        original: item
                    });
                    for (let j = 0; j < tieCount; j++) allResults.push({ type: 'Tie' });
                });
            });

            const targetIndex = targetHand - 1;
            if (allResults[targetIndex]) {
                handData = allResults[targetIndex];
                finalTimeStr = record.timeStr;
                isBacktracked = (i < history.length - 1);
                break;
            }
        }

        if (handData) {
            summary[handData.type]++;
            tableResults.push({
                tableId,
                tableName: tableInfo.name,
                time: finalTimeStr,
                result: handData.type,
                isBacktracked,
                original: handData.original
            });
        }
    });

    const total = summary.Player + summary.Banker + summary.Tie;
    return {
        summary,
        total,
        tableResults,
        pRate: total > 0 ? ((summary.Player / total) * 100).toFixed(1) : 0,
        bRate: total > 0 ? ((summary.Banker / total) * 100).toFixed(1) : 0,
        tRate: total > 0 ? ((summary.Tie / total) * 100).toFixed(1) : 0,
        targetHand
    };
}