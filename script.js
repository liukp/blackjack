// 游戏状态
const gameState = {
    deck: [],
    playerHand: [],
    dealerHand: [],
    balance: 1000,
    currentBet: 0,
    gameInProgress: false,
    wins: 0,
    losses: 0,
    ties: 0,
    dealerHiddenCard: null
};

// 扑克牌花色和值
const suits = ['♠', '♥', '♦', '♣'];
const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

// DOM 元素
const elements = {
    startBtn: document.getElementById('start-btn'),
    hitBtn: document.getElementById('hit-btn'),
    standBtn: document.getElementById('stand-btn'),
    doubleBtn: document.getElementById('double-btn'),
    playerCards: document.getElementById('player-cards'),
    dealerCards: document.getElementById('dealer-cards'),
    playerScore: document.getElementById('player-score'),
    dealerScore: document.getElementById('dealer-score'),
    balance: document.getElementById('balance'),
    betAmount: document.getElementById('bet-amount'),
    message: document.getElementById('message'),
    wins: document.getElementById('wins'),
    losses: document.getElementById('losses'),
    ties: document.getElementById('ties')
};

// 初始化游戏
function initGame() {
    elements.startBtn.addEventListener('click', startGame);
    elements.hitBtn.addEventListener('click', hit);
    elements.standBtn.addEventListener('click', stand);
    elements.doubleBtn.addEventListener('click', doubleDown);
    updateDisplay();
}

// 创建牌组
function createDeck() {
    const deck = [];
    for (let suit of suits) {
        for (let value of values) {
            const color = (suit === '♥' || suit === '♦') ? 'red' : 'black';
            deck.push({ suit, value, color });
        }
    }
    return shuffleDeck(deck);
}

// 洗牌
function shuffleDeck(deck) {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
}

// 计算手牌点数
function calculateScore(hand) {
    let score = 0;
    let aces = 0;
    
    for (let card of hand) {
        if (card.value === 'A') {
            aces++;
            score += 11;
        } else if (['J', 'Q', 'K'].includes(card.value)) {
            score += 10;
        } else {
            score += parseInt(card.value);
        }
    }
    
    // 处理 A 的值（11 或 1）
    while (score > 21 && aces > 0) {
        score -= 10;
        aces--;
    }
    
    return score;
}

// 发牌
function dealCard(hand, container, hidden = false) {
    if (gameState.deck.length === 0) {
        gameState.deck = createDeck();
    }
    
    const card = gameState.deck.pop();
    hand.push(card);
    
    const cardElement = createCardElement(card, hidden);
    container.appendChild(cardElement);
    
    return card;
}

// 创建卡牌元素
function createCardElement(card, hidden = false) {
    const cardDiv = document.createElement('div');
    cardDiv.className = `card ${card.color}`;
    
    if (hidden) {
        cardDiv.classList.add('back');
        cardDiv.innerHTML = '🂠';
        cardDiv.dataset.hidden = 'true';
    } else {
        cardDiv.innerHTML = `
            <div class="card-value">${card.value}</div>
            <div class="card-suit">${card.suit}</div>
            <div class="card-value">${card.value}</div>
        `;
    }
    
    return cardDiv;
}

// 开始游戏
function startGame() {
    const betAmount = parseInt(elements.betAmount.value);
    
    if (betAmount > gameState.balance) {
        showMessage('筹码不足！', 'lose');
        return;
    }
    
    if (betAmount < 10) {
        showMessage('最小下注金额为 10！', 'lose');
        return;
    }
    
    // 重置游戏状态
    gameState.currentBet = betAmount;
    gameState.balance -= betAmount;
    gameState.gameInProgress = true;
    gameState.playerHand = [];
    gameState.dealerHand = [];
    gameState.deck = createDeck();
    
    // 清空卡牌显示
    elements.playerCards.innerHTML = '';
    elements.dealerCards.innerHTML = '';
    elements.message.innerHTML = '';
    elements.message.className = 'message';
    
    // 发初始牌
    dealCard(gameState.playerHand, elements.playerCards);
    gameState.dealerHiddenCard = dealCard(gameState.dealerHand, elements.dealerCards, true);
    dealCard(gameState.playerHand, elements.playerCards);
    dealCard(gameState.dealerHand, elements.dealerCards);
    
    updateScore();
    updateButtons(true);
    
    // 检查玩家是否直接获得21点
    if (calculateScore(gameState.playerHand) === 21) {
        setTimeout(() => stand(), 500);
    }
}

// 要牌
function hit() {
    dealCard(gameState.playerHand, elements.playerCards);
    updateScore();
    
    const playerScore = calculateScore(gameState.playerHand);
    
    if (playerScore > 21) {
        endGame('爆牌！庄家获胜！', 'lose');
    } else if (playerScore === 21) {
        stand();
    } else {
        elements.doubleBtn.disabled = true;
    }
}

// 停牌
function stand() {
    // 翻开庄家的隐藏牌
    const hiddenCard = elements.dealerCards.querySelector('[data-hidden="true"]');
    if (hiddenCard) {
        hiddenCard.outerHTML = createCardElement(gameState.dealerHiddenCard).outerHTML;
    }
    
    updateScore(true);
    
    // 庄家抽牌（少于17点时必须抽牌）
    setTimeout(() => {
        dealerPlay();
    }, 500);
}

// 加倍下注
function doubleDown() {
    if (gameState.currentBet * 2 > gameState.balance + gameState.currentBet) {
        showMessage('筹码不足以加倍！', 'lose');
        return;
    }
    
    gameState.balance -= gameState.currentBet;
    gameState.currentBet *= 2;
    updateDisplay();
    
    dealCard(gameState.playerHand, elements.playerCards);
    updateScore();
    
    const playerScore = calculateScore(gameState.playerHand);
    
    if (playerScore > 21) {
        endGame('爆牌！庄家获胜！', 'lose');
    } else {
        stand();
    }
}

// 庄家游戏逻辑
function dealerPlay() {
    let dealerScore = calculateScore(gameState.dealerHand);
    
    function dealerHit() {
        if (dealerScore < 17) {
            setTimeout(() => {
                dealCard(gameState.dealerHand, elements.dealerCards);
                updateScore(true);
                dealerScore = calculateScore(gameState.dealerHand);
                dealerHit();
            }, 500);
        } else {
            determineWinner();
        }
    }
    
    dealerHit();
}

// 判断胜负
function determineWinner() {
    const playerScore = calculateScore(gameState.playerHand);
    const dealerScore = calculateScore(gameState.dealerHand);
    
    if (dealerScore > 21) {
        endGame(`庄家爆牌！你赢了 ${gameState.currentBet * 2} 筹码！`, 'win');
        gameState.balance += gameState.currentBet * 2;
        gameState.wins++;
    } else if (playerScore > dealerScore) {
        endGame(`你赢了 ${gameState.currentBet * 2} 筹码！`, 'win');
        gameState.balance += gameState.currentBet * 2;
        gameState.wins++;
    } else if (playerScore < dealerScore) {
        endGame('庄家获胜！', 'lose');
        gameState.losses++;
    } else {
        endGame(`平局！返还 ${gameState.currentBet} 筹码`, 'tie');
        gameState.balance += gameState.currentBet;
        gameState.ties++;
    }
    
    updateStats();
}

// 结束游戏
function endGame(message, type) {
    gameState.gameInProgress = false;
    showMessage(message, type);
    updateButtons(false);
    updateDisplay();
    
    if (gameState.balance === 0) {
        setTimeout(() => {
            if (confirm('筹码用完了！重新开始游戏？')) {
                gameState.balance = 1000;
                gameState.wins = 0;
                gameState.losses = 0;
                gameState.ties = 0;
                updateDisplay();
                updateStats();
            }
        }, 1500);
    }
}

// 显示消息
function showMessage(message, type) {
    elements.message.textContent = message;
    elements.message.className = `message ${type}`;
}

// 更新分数显示
function updateScore(showDealer = false) {
    const playerScore = calculateScore(gameState.playerHand);
    elements.playerScore.textContent = playerScore;
    
    if (showDealer) {
        const dealerScore = calculateScore(gameState.dealerHand);
        elements.dealerScore.textContent = dealerScore;
    } else {
        // 只显示庄家明牌的分数
        if (gameState.dealerHand.length > 1) {
            const visibleCard = gameState.dealerHand[1];
            let score = 0;
            if (visibleCard.value === 'A') {
                score = 11;
            } else if (['J', 'Q', 'K'].includes(visibleCard.value)) {
                score = 10;
            } else {
                score = parseInt(visibleCard.value);
            }
            elements.dealerScore.textContent = score;
        } else {
            elements.dealerScore.textContent = '0';
        }
    }
}

// 更新按钮状态
function updateButtons(enabled) {
    elements.startBtn.disabled = enabled;
    elements.hitBtn.disabled = !enabled;
    elements.standBtn.disabled = !enabled;
    elements.doubleBtn.disabled = !enabled || gameState.playerHand.length > 2;
    elements.betAmount.disabled = enabled;
}

// 更新显示
function updateDisplay() {
    elements.balance.textContent = gameState.balance;
}

// 更新统计
function updateStats() {
    elements.wins.textContent = gameState.wins;
    elements.losses.textContent = gameState.losses;
    elements.ties.textContent = gameState.ties;
}

// 启动游戏
initGame();
