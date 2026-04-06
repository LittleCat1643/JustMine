const timerDisplay = document.querySelector('.header > .timer > .screen > span');
const minesDisplay = document.querySelector('.header > .mines > .screen > span');
const smileDisplay = document.querySelector('.header > .smile > .image');
const toggleDisplay = document.querySelector('.footer > .toggle');

const fieldElement = document.querySelector('.layout > .field');

let field = [];

let fieldWidth = 0;
let fieldHeight = 0;
let minesCount = 0;
let openedCount = 0;
let moveCount = 0;
let timer = 0;
let flags = 0;
let timerInterval = null;
let bombTimeouts = [];
let isLose = false;
let clickMode = 1;

function getEmptyField() {
    const field = [];
    
    for (let x = 0; x < fieldHeight; x++) {
        const row = [];
        
        for (let y = 0; y < fieldWidth; y++) {
            row.push({
                hasMine: false,
                minesAround: 0,
                isOpened: false,
                hasFlag: false
            });
        }
        
        field.push(row);
    }
    
    return field;
}

function drawField() {
    fieldElement.textContent = '';

    field.forEach((line, y) => {
        const row = document.createElement('div');

        row.classList.add('line');

        line.forEach((cell, x) => {
            const square = document.createElement('div');

            square.dataset.x = x;
            square.dataset.y = y;

            square.classList.add('cell');

            row.appendChild(square);
        });

        fieldElement.appendChild(row);
    });
}

function placeMines() {
    let fields = [];

    for (let x = 0; x < fieldHeight; x++) {
        for (let y = 0; y < fieldWidth; y++) {
            if (!field[x][y].isOpened) {
                fields.push([x, y]);
            }
        }
    }

    for (let formerPos = fields.length - 1; formerPos > 0; formerPos--) {
        const randomPos = Math.floor(Math.random() * (formerPos + 1));

        [fields[formerPos], fields[randomPos]] = [fields[randomPos], fields[formerPos]];
    }

    for (let pos = 0; pos < minesCount; pos++) {
        const x = fields[pos][0];
        const y = fields[pos][1];

        field[x][y].hasMine = true;
    }
}

function countMines() {
    for (let x = 0; x < fieldHeight; x++) {
        for (let y = 0; y < fieldWidth; y++) {
            let count = 0;

            if (field[x][y].hasMine !== true) {
                for (let z = -1; z <= 1; z++) {
                    for (let w = -1; w <= 1; w++) {
                        if (!(z == 0 && w == 0)) {
                            const newX = x + z;
                            const newY = y + w;
        
                            if (newX >= 0 && newX < fieldHeight && newY >= 0 && newY < fieldWidth) {
                                if (field[newX][newY].hasMine === true) {
                                    count += 1;
                                }
                            }
                        }
                    }
                }

                field[x][y].minesAround = count;
            }
        }
    }
}

function bombAllMines() {
    let count = 1;

    for (let x = 0; x < fieldHeight; x++) {
        for (let y = 0; y < fieldWidth; y++) {
            if (field[x][y].hasMine === true && !field[x][y].hasFlag) {
                const timeoutId = setTimeout(() => {
                    if (field[x] && field[x][y] && field[x][y].hasMine) {
                        field[x][y].isOpened = true;

                        const square = document.querySelector(`.layout > .field > .line:nth-child(${y + 1}) > .cell:nth-child(${x + 1})`);
                        
                        cellDisplay(x, y, square);
                        soundPlay('boom');
                    }
                    
                    const index = bombTimeouts.indexOf(timeoutId);

                    if (index > -1) {
                        bombTimeouts.splice(index, 1);
                    }
                }, 100 * count);

                bombTimeouts.push(timeoutId);
                count += 1;
            }
        }
    }
}

function cancelAllBombTimeouts() {
    for (let i = 0; i < bombTimeouts.length; i++) {
        clearTimeout(bombTimeouts[i]);
    }

    bombTimeouts = [];
}

function openCell(x, y) {
    if (x >= 0 && x < fieldHeight && y >= 0 && y < fieldWidth) {
        const cell = field[x][y];

        if (!(cell.isOpened || cell.hasFlag)) {
            cell.isOpened = true;
            openedCount += 1;

            const square = document.querySelector(`.layout > .field > .line:nth-child(${y + 1}) > .cell:nth-child(${x + 1})`);
        
            cellDisplay(x, y, square);
            
            if (cell.minesAround == 0 && !cell.hasMine) {
                for (let z = -1; z <= 1; z++) {
                    for (let w = -1; w <= 1; w++) {
                        if (!(z == 0 && w == 0)) {
                            const newX = x + z;
                            const newY = y + w;

                            openCell(newX, newY);
                        }
                    }
                }
            }

            if (cell.hasMine) {
                lose();
            }
        }
    }

    if (openedCount == (fieldWidth * fieldHeight) - minesCount) {
        win();
    }
}

function putFlag(x, y) {
    const cell = field[x][y];

    if (!cell.isOpened) {
        if (cell.hasFlag === true) {
            field[x][y].hasFlag = false;
            flags -= 1;
        } else {
            if (flags < minesCount) {
                field[x][y].hasFlag = true;
                flags += 1;

                soundPlay('flag');
            }
        }

        const square = document.querySelector(`.layout > .field > .line:nth-child(${y + 1}) > .cell:nth-child(${x + 1})`);
    
        cellDisplay(x, y, square);
        printMines();
    }
}

function cellDisplay(x, y, square) {
    const cell = field[x][y];

    square.classList.remove('flag', 'opened', 'mine', 'empty');

    for (let i = 1; i <= 8; i++) {
        square.classList.remove(`number-${i}`);
    }
    
    if (cell.isOpened) {
        square.classList.add('opened');
        
        if (cell.hasMine) {
            square.classList.add('mine');
        } else if (cell.minesAround > 0) {
            square.textContent = cell.minesAround;
            square.classList.add(`number-${cell.minesAround}`);
        } else {
            square.classList.add('empty');
        }
    } else if (cell.hasFlag) {
        square.classList.add('flag');
    }
}

function padWithZeros(number) {
    if (number > 999) {
        return 999;
    }

    const string = number.toString();
    
    if (string.length < 3) {
        return '0'.repeat(3 - string.length) + string;
    }
    
    return string;
  }

function printTimer() {
    timerDisplay.textContent = padWithZeros(timer);
}

function printMines() {
    minesDisplay.textContent = padWithZeros(minesCount - flags);
}

function printSmile(file) {
    smileDisplay.innerHTML = `<img src="images/${file}.png">`;
}

function printToggle() {
    if (clickMode == 0) {
        toggleDisplay.innerHTML = '<img src="images/flag.png">';
    } else {
        toggleDisplay.innerHTML = '<img src="images/shovel.png">';
    }
}

function switchToggle() {
    if (clickMode == 0) {
        clickMode = 1;
    } else {
        clickMode = 0;
    }

    printToggle();
}

function startTimer() {
    timerInterval = setInterval(() => {
        timer += 1;
        printTimer();
    }, 1000);
}

function soundPlay(file) {
    const audio = new Audio(`sounds/${file}.mp3`);
    audio.play();
}

function win() {
    isLose = true;

    clearInterval(timerInterval);
    printSmile('cool');
}

function lose() {
    isLose = true;

    bombAllMines();
    clearInterval(timerInterval);
    printSmile('lose');
}

function calcFont() {
    const cells = document.querySelectorAll('.cell');

    cells.forEach(square => {
        square.style.fontSize = Math.floor(square.clientHeight / 1.5) + 'px';
    });
}

function attachCellEventListeners() {
    const cells = document.querySelectorAll('.layout > .field > .line > .cell');
    
    cells.forEach(square => {
        square.removeEventListener('click', square.clickHandler);
        square.removeEventListener('contextmenu', square.contextmenuHandler);
        square.removeEventListener('mousedown', square.mousedownHandler);
        square.removeEventListener('mouseup', square.mouseupHandler);
        square.removeEventListener('touchstart', square.touchstartHandler);
        square.removeEventListener('touchend', square.touchendHandler);
        square.removeEventListener('touchcancel', square.touchcancelHandler);
        
        square.clickHandler = () => {
            if (!isLose) {
                if (clickMode == 1) {
                    if (moveCount == 0) {
                        const firstX = Number(square.dataset.x);
                        const firstY = Number(square.dataset.y);
                        
                        field[firstX][firstY].isOpened = true;
        
                        placeMines();
        
                        field[firstX][firstY].isOpened = false;
        
                        countMines();
                        startTimer();
                        printMines();
                    }
        
                    openCell(Number(square.dataset.x), Number(square.dataset.y));
                    soundPlay('click');
        
                    moveCount += 1;
                } else {
                    putFlag(Number(square.dataset.x), Number(square.dataset.y));

                    if (moveCount != 0) {
                        moveCount += 1;
                    }
                }
            }
        };
        
        square.contextmenuHandler = (event) => {
            if (!isLose) {
                event.preventDefault();
                
                putFlag(Number(square.dataset.x), Number(square.dataset.y));

                if (moveCount != 0) {
                    moveCount += 1;
                }
            }
        };
        
        square.mousedownHandler = () => {
            if (!isLose) {
                if (field[Number(square.dataset.x)][Number(square.dataset.y)].isOpened === false) {
                    printSmile('surprise');
                }
            }
        };
        
        square.mouseupHandler = () => {
            if (!isLose) {
                printSmile('good');
            }
        };
        
        square.touchstartHandler = (event) => {
            if (!isLose) {
                event.preventDefault();

                if (clickMode == 1) {
                    if (moveCount == 0) {
                        const firstX = Number(square.dataset.x);
                        const firstY = Number(square.dataset.y);
                        
                        field[firstX][firstY].isOpened = true;
        
                        placeMines();
        
                        field[firstX][firstY].isOpened = false;
        
                        countMines();
                        startTimer();
                        printMines();
                    }
        
                    openCell(Number(square.dataset.x), Number(square.dataset.y));
                    soundPlay('click');
        
                    moveCount += 1;
    
                    if (field[Number(square.dataset.x)][Number(square.dataset.y)].isOpened === false) {
                        printSmile('surprise');
                    }
                } else {
                    putFlag(Number(square.dataset.x), Number(square.dataset.y));

                    if (moveCount != 0) {
                        moveCount += 1;
                    }
                }
            }
        };
        
        square.touchendHandler = () => {
            if (!isLose) {
                printSmile('good');
            }
        };
        
        square.touchcancelHandler = () => {
            if (!isLose) {
                printSmile('good');
            }
        };
        
        square.addEventListener('click', square.clickHandler);
        square.addEventListener('contextmenu', square.contextmenuHandler);
        square.addEventListener('mousedown', square.mousedownHandler);
        square.addEventListener('mouseup', square.mouseupHandler);
        square.addEventListener('touchstart', square.touchstartHandler);
        square.addEventListener('touchend', square.touchendHandler);
        square.addEventListener('touchcancel', square.touchcancelHandler);
    });
}

function startGame(width, height, mines) {
    fieldWidth = width;
    fieldHeight = height;
    minesCount = mines;
    openedCount = 0;
    moveCount = 0;
    timer = 0;
    flags = 0;

    if (timerInterval !== null) {
        clearInterval(timerInterval);
    }

    isLose = false;

    field = getEmptyField();

    drawField();

    cancelAllBombTimeouts();

    printTimer();
    printMines();
    printToggle();
    printSmile('good');

    calcFont();

    attachCellEventListeners();

    window.addEventListener('resize', () => {
        calcFont();
    });
}

document.addEventListener('DOMContentLoaded', () => {
    let currentWidth = 12;
    let currentHeight = 12;
    let currentMines = 18;

    startGame(currentWidth, currentHeight, currentMines);

    smileDisplay.addEventListener('click', () => {
        startGame(currentWidth, currentHeight, currentMines);
    });

    toggleDisplay.addEventListener('click', () => {
        switchToggle();
    });
});