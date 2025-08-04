// Variables globales
let model = null;
let trainingData = [];
let trainingLabels = [];
let currentDigit = 0;
let isDrawing = false;
let modelTrained = false;
let canvas,
    ctx;
let animationId;
let isAnimating = false;
let nodes = [];
let connections = [];

// Configuración de la red
const networkConfig = {
    layers: [
        784, 128, 64, 10
    ],
    layerNames: [
        'Entrada', 'Dense 1', 'Dense 2', 'Salida'
    ],
    activations: ['', 'ReLU', 'ReLU', 'Softmax']
};

// Configuración de canvas
const canvases = ['trainingCanvas', 'predictionCanvas'];
const contexts = {};

// Inicializar aplicación
document.addEventListener('DOMContentLoaded', function () {
    console.log('DOM cargado, inicializando aplicación...');

    initializeCanvases();
    setupDigitSelector();
    createModel();
    updateConfidenceBars();
    createNetworkVisualization();

    // Usar setTimeout para asegurar que todos los elementos estén disponibles
    setTimeout(() => {
        generatePixelGrid();
        generateResultBars();
    }, 100);

    updateStats();
});

// Inicializar canvas
function initializeCanvases() {
    canvases.forEach(canvasId => {
        const canvas = document.getElementById(canvasId);
        const ctx = canvas.getContext('2d');
        contexts[canvasId] = ctx;

        // Configurar estilo del canvas
        ctx.lineWidth = 15;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#000';
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Event listeners para dibujar
        canvas.addEventListener('mousedown', startDrawing);
        canvas.addEventListener('mousemove', draw);
        canvas.addEventListener('mouseup', stopDrawing);
        canvas.addEventListener('mouseout', stopDrawing);

        // Soporte táctil
        canvas.addEventListener('touchstart', handleTouch);
        canvas.addEventListener('touchmove', handleTouch);
        canvas.addEventListener('touchend', stopDrawing);
    });
}

function createNetworkVisualization() {
    nodes = [];
    connections = [];

    const layers = networkConfig.layers;
    // Usar dimensiones fijas para la visualización de la red
    const canvasWidth = 600;
    const canvasHeight = 400;
    const layerSpacing = canvasWidth / (layers.length + 1);

    // Crear nodos
    layers.forEach((nodeCount, layerIndex) => {
        const x = layerSpacing * (layerIndex + 1);
        const maxNodesToShow = Math.min(nodeCount, 12); // Limitar nodos mostrados
        const nodeSpacing = canvasHeight / (maxNodesToShow + 1);

        for (let i = 0; i < maxNodesToShow; i++) {
            const y = nodeSpacing * (i + 1);
            nodes.push({
                x,
                y,
                layer: layerIndex,
                active: false,
                activation: 0
            });
        }
    });

    // Crear conexiones entre capas
    for (let layer = 0; layer < layers.length - 1; layer++) {
        const currentLayerNodes = nodes.filter(n => n.layer === layer);
        const nextLayerNodes = nodes.filter(n => n.layer === layer + 1);

        currentLayerNodes.forEach(node1 => {
            nextLayerNodes.forEach(node2 => {
                connections.push({
                    from: node1,
                    to: node2,
                    weight: (Math.random() - 0.5) * 2,
                    active: false
                });
            });
        });
    }

    drawNetwork();
}

function drawNetwork() {
    // Esta función se mantiene para compatibilidad pero no se usa actualmente
    // La visualización de la red se maneja de forma diferente en el HTML/CSS
    console.log('Red neuronal inicializada con', nodes.length, 'nodos y', connections.length, 'conexiones');
}

function startAnimation() {
    if (isAnimating) 
        return;
    


    isAnimating = true;
    animate();
}

function stopAnimation() {
    isAnimating = false;
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    // Resetear estados
    nodes.forEach(node => {
        node.active = false;
        node.activation = 0;
    });
    connections.forEach(conn => {
        conn.active = false;
    });
}

function animate() {
    if (! isAnimating) 
        return;
    


    // Activar nodos aleatoriamente
    nodes.forEach(node => {
        if (Math.random() < 0.1) {
            node.active = true;
            node.activation = Math.random();
        } else if (Math.random() < 0.05) {
            node.active = false;
            node.activation = 0;
        }
    });

    // Activar conexiones aleatoriamente
    connections.forEach(conn => {
        if (conn.from.active && Math.random() < 0.3) {
            conn.active = true;
        } else if (Math.random() < 0.1) {
            conn.active = false;
        }
    });

    updateRealTimeStats();

    animationId = requestAnimationFrame(animate);
}

function simulateForwardPass() { // Simular una pasada hacia adelante
    let currentLayer = 0;

    function activateLayer() { // Desactivar capa anterior
        if (currentLayer > 0) {
            nodes.forEach(node => {
                if (node.layer === currentLayer - 1) {
                    node.active = false;
                }
            });
        }

        // Activar capa actual
        nodes.forEach(node => {
            if (node.layer === currentLayer) {
                node.active = true;
                node.activation = Math.random();
            }
        });

        // Activar conexiones hacia la siguiente capa
        connections.forEach(conn => {
            if (conn.from.layer === currentLayer) {
                conn.active = true;
            } else {
                conn.active = false;
            }
        });

        currentLayer++;

        if (currentLayer < networkConfig.layers.length) {
            setTimeout(activateLayer, 1000);
        } else { // Resetear después de completar
            setTimeout(() => {
                nodes.forEach(node => node.active = false);
                connections.forEach(conn => conn.active = false);
            }, 2000);
        }
    }

    activateLayer();
}

function updateStats() { // Calcular parámetros totales
    let totalParams = 0;
    for (let i = 0; i < networkConfig.layers.length - 1; i++) {
        totalParams += networkConfig.layers[i] * networkConfig.layers[i + 1];
        totalParams += networkConfig.layers[i + 1]; // bias
    }

    document.getElementById('totalParams').textContent = totalParams.toLocaleString();
}

function updateRealTimeStats() { // Simular cambios en métricas durante el entrenamiento
    const accuracy = 90 + Math.random() * 10;
    const loss = 0.01 + Math.random() * 0.1;

    document.getElementById('currentAccuracy').textContent = accuracy.toFixed(1) + '%';
    document.getElementById('currentLoss').textContent = loss.toFixed(4);
}

function showWeights() {
    alert('Visualización de pesos: Los colores de las conexiones representan los pesos.\n' + 'Azul: Pesos positivos\n' + 'Rojo: Pesos negativos\n' + 'Grosor: Magnitud del peso');
}

function showGradients() {
    alert('Los gradientes se calculan durante el entrenamiento usando backpropagation.\n' + 'Indican qué tan rápido cambia la pérdida respecto a cada peso.');
}

// Generar grid de píxeles simulado
function generatePixelGrid() {
    const grid = document.getElementById('pixelGrid');
    if (! grid) {
        console.error('No se encontró el elemento pixelGrid');
        return;
    }

    // Limpiar contenido previo
    grid.innerHTML = '';

    // Patrón simplificado del número "2"
    const pattern = [
        0.1,
        0.8,
        0.9,
        0.9,
        0.8,
        0.1,
        0.0,
        0.0,
        0.7,
        0.9,
        0.3,
        0.1,
        0.9,
        0.7,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.2,
        0.9,
        0.6,
        0.0,
        0.0,
        0.0,
        0.0,
        0.1,
        0.8,
        0.9,
        0.2,
        0.0,
        0.0,
        0.0,
        0.2,
        0.8,
        0.9,
        0.3,
        0.0,
        0.0,
        0.0,
        0.1,
        0.8,
        0.9,
        0.4,
        0.0,
        0.0,
        0.0,
        0.0,
        0.7,
        0.9,
        0.6,
        0.1,
        0.1,
        0.1,
        0.1,
        0.0,
        0.9,
        0.9,
        0.9,
        0.9,
        0.9,
        0.9,
        0.9,
        0.1
    ];

    pattern.forEach(value => {
        const pixel = document.createElement('div');
        pixel.className = 'pixel';
        pixel.style.backgroundColor = `rgba(102, 126, 234, ${value})`;
        pixel.textContent = value.toFixed(1);
        grid.appendChild(pixel);
    });
}

// Generar barras de resultado
function generateResultBars() {
    const container = document.getElementById('resultBars');
    if (! container) {
        console.error('No se encontró el elemento resultBars');
        return;
    }

    // Limpiar contenido previo
    container.innerHTML = '';

    const probabilities = [
        0.1,
        0.5,
        99.9,
        0.2,
        0.0,
        0.1,
        0.0,
        0.3,
        0.1,
        0.8
    ];

    probabilities.forEach((prob, index) => {
        const barContainer = document.createElement('div');
        barContainer.style.margin = '8px 0';
        barContainer.innerHTML = `
            <div style="display: flex; align-items: center; margin-bottom: 5px;">
                <span style="width: 30px; font-weight: bold;">${index}</span>
                <div class="result-bar" style="flex: 1; margin: 0 10px;">
                    <div class="result-fill" style="width: ${prob}%;">
                        ${
            prob.toFixed(1)
        }%
                    </div>
                </div>
            </div>
        `;
        container.appendChild(barContainer);
    });
}

// Simular diferentes números
function simulateNumber(digit) { // Patrones de píxeles para cada dígito (8x8 simplificado)
    const pixelPatterns = {
        0: [
            0.1,
            0.8,
            0.9,
            0.9,
            0.9,
            0.8,
            0.1,
            0.0,
            0.8,
            0.9,
            0.2,
            0.1,
            0.1,
            0.9,
            0.8,
            0.0,
            0.9,
            0.3,
            0.0,
            0.0,
            0.0,
            0.2,
            0.9,
            0.0,
            0.9,
            0.2,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.0,
            0.9,
            0.2,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.0,
            0.9,
            0.3,
            0.0,
            0.0,
            0.0,
            0.2,
            0.9,
            0.0,
            0.8,
            0.9,
            0.2,
            0.1,
            0.1,
            0.9,
            0.8,
            0.0,
            0.1,
            0.8,
            0.9,
            0.9,
            0.9,
            0.8,
            0.1,
            0.0
        ],
        1: [
            0.0,
            0.0,
            0.2,
            0.9,
            0.9,
            0.1,
            0.0,
            0.0,
            0.0,
            0.1,
            0.8,
            0.9,
            0.9,
            0.1,
            0.0,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.9,
            0.1,
            0.0,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.9,
            0.1,
            0.0,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.9,
            0.1,
            0.0,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.9,
            0.1,
            0.0,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.9,
            0.1,
            0.0,
            0.0,
            0.1,
            0.8,
            0.9,
            0.9,
            0.9,
            0.9,
            0.8,
            0.1
        ],
        2: [
            0.1,
            0.8,
            0.9,
            0.9,
            0.8,
            0.1,
            0.0,
            0.0,
            0.7,
            0.9,
            0.3,
            0.1,
            0.9,
            0.7,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.2,
            0.9,
            0.6,
            0.0,
            0.0,
            0.0,
            0.0,
            0.1,
            0.8,
            0.9,
            0.2,
            0.0,
            0.0,
            0.0,
            0.2,
            0.8,
            0.9,
            0.3,
            0.0,
            0.0,
            0.0,
            0.1,
            0.8,
            0.9,
            0.4,
            0.0,
            0.0,
            0.0,
            0.0,
            0.7,
            0.9,
            0.6,
            0.1,
            0.1,
            0.1,
            0.1,
            0.0,
            0.9,
            0.9,
            0.9,
            0.9,
            0.9,
            0.9,
            0.9,
            0.1
        ],
        3: [
            0.1,
            0.8,
            0.9,
            0.9,
            0.9,
            0.8,
            0.1,
            0.0,
            0.0,
            0.1,
            0.2,
            0.1,
            0.1,
            0.9,
            0.7,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.6,
            0.0,
            0.0,
            0.2,
            0.8,
            0.9,
            0.9,
            0.8,
            0.2,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.6,
            0.0,
            0.0,
            0.1,
            0.2,
            0.1,
            0.1,
            0.9,
            0.7,
            0.0,
            0.1,
            0.8,
            0.9,
            0.9,
            0.9,
            0.8,
            0.1,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0
        ],
        4: [
            0.0,
            0.0,
            0.1,
            0.9,
            0.9,
            0.1,
            0.0,
            0.0,
            0.0,
            0.1,
            0.8,
            0.9,
            0.9,
            0.1,
            0.0,
            0.0,
            0.1,
            0.8,
            0.9,
            0.2,
            0.9,
            0.1,
            0.0,
            0.0,
            0.8,
            0.9,
            0.2,
            0.1,
            0.9,
            0.1,
            0.0,
            0.0,
            0.9,
            0.9,
            0.9,
            0.9,
            0.9,
            0.9,
            0.9,
            0.1,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.1,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.1,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.1,
            0.0,
            0.0
        ],
        5: [
            0.9,
            0.9,
            0.9,
            0.9,
            0.9,
            0.9,
            0.9,
            0.1,
            0.9,
            0.7,
            0.1,
            0.1,
            0.1,
            0.1,
            0.0,
            0.0,
            0.9,
            0.2,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.9,
            0.9,
            0.9,
            0.9,
            0.8,
            0.1,
            0.0,
            0.0,
            0.0,
            0.1,
            0.2,
            0.1,
            0.9,
            0.7,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.6,
            0.0,
            0.7,
            0.9,
            0.3,
            0.1,
            0.9,
            0.8,
            0.1,
            0.0,
            0.1,
            0.8,
            0.9,
            0.9,
            0.8,
            0.1,
            0.0,
            0.0
        ],
        6: [
            0.1,
            0.8,
            0.9,
            0.9,
            0.8,
            0.1,
            0.0,
            0.0,
            0.8,
            0.9,
            0.2,
            0.1,
            0.1,
            0.1,
            0.0,
            0.0,
            0.9,
            0.3,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.9,
            0.9,
            0.9,
            0.9,
            0.8,
            0.1,
            0.0,
            0.0,
            0.9,
            0.3,
            0.1,
            0.1,
            0.9,
            0.7,
            0.0,
            0.0,
            0.9,
            0.2,
            0.0,
            0.0,
            0.1,
            0.9,
            0.6,
            0.0,
            0.8,
            0.9,
            0.2,
            0.1,
            0.9,
            0.8,
            0.1,
            0.0,
            0.1,
            0.8,
            0.9,
            0.9,
            0.8,
            0.1,
            0.0,
            0.0
        ],
        7: [
            0.9,
            0.9,
            0.9,
            0.9,
            0.9,
            0.9,
            0.9,
            0.1,
            0.1,
            0.1,
            0.1,
            0.1,
            0.1,
            0.9,
            0.6,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.8,
            0.9,
            0.2,
            0.0,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.7,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.8,
            0.9,
            0.2,
            0.0,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.7,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.8,
            0.9,
            0.2,
            0.0,
            0.0,
            0.0,
            0.0,
            0.1,
            0.9,
            0.7,
            0.0,
            0.0,
            0.0,
            0.0
        ],
        8: [
            0.1,
            0.8,
            0.9,
            0.9,
            0.8,
            0.1,
            0.0,
            0.0,
            0.8,
            0.9,
            0.2,
            0.1,
            0.9,
            0.8,
            0.0,
            0.0,
            0.9,
            0.3,
            0.0,
            0.0,
            0.2,
            0.9,
            0.0,
            0.0,
            0.8,
            0.9,
            0.9,
            0.9,
            0.9,
            0.8,
            0.0,
            0.0,
            0.9,
            0.3,
            0.0,
            0.0,
            0.2,
            0.9,
            0.0,
            0.0,
            0.9,
            0.2,
            0.0,
            0.0,
            0.1,
            0.9,
            0.0,
            0.0,
            0.8,
            0.9,
            0.2,
            0.1,
            0.9,
            0.8,
            0.0,
            0.0,
            0.1,
            0.8,
            0.9,
            0.9,
            0.8,
            0.1,
            0.0,
            0.0
        ],
        9: [
            0.1,
            0.8,
            0.9,
            0.9,
            0.8,
            0.1,
            0.0,
            0.0,
            0.8,
            0.9,
            0.2,
            0.1,
            0.9,
            0.8,
            0.0,
            0.0,
            0.9,
            0.3,
            0.0,
            0.0,
            0.2,
            0.9,
            0.0,
            0.0,
            0.8,
            0.9,
            0.2,
            0.1,
            0.9,
            0.9,
            0.0,
            0.0,
            0.1,
            0.8,
            0.9,
            0.9,
            0.9,
            0.9,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.0,
            0.2,
            0.9,
            0.0,
            0.0,
            0.1,
            0.1,
            0.2,
            0.1,
            0.9,
            0.8,
            0.0,
            0.0,
            0.1,
            0.8,
            0.9,
            0.9,
            0.8,
            0.1,
            0.0,
            0.0
        ]
    };

    // Probabilidades de predicción para cada dígito
    const probabilities = {
        0: [
            97.8,
            0.3,
            0.1,
            0.0,
            0.2,
            0.0,
            0.1,
            0.0,
            1.2,
            0.3
        ],
        1: [
            0.2,
            98.9,
            0.1,
            0.0,
            0.3,
            0.0,
            0.0,
            0.1,
            0.2,
            0.2
        ],
        2: [
            0.1,
            0.5,
            99.9,
            0.2,
            0.0,
            0.1,
            0.0,
            0.3,
            0.1,
            0.8
        ],
        3: [
            0.0,
            0.1,
            0.3,
            97.2,
            0.0,
            0.8,
            0.0,
            0.2,
            1.1,
            0.3
        ],
        4: [
            0.1,
            0.2,
            0.0,
            0.0,
            98.7,
            0.0,
            0.1,
            0.3,
            0.2,
            0.4
        ],
        5: [
            0.2,
            0.0,
            0.1,
            0.8,
            0.0,
            97.9,
            0.3,
            0.0,
            0.4,
            0.3
        ],
        6: [
            0.3,
            0.0,
            0.0,
            0.1,
            0.0,
            0.2,
            98.8,
            0.0,
            0.4,
            0.2
        ],
        7: [
            0.0,
            0.2,
            0.1,
            0.0,
            0.1,
            0.0,
            0.0,
            98.5,
            0.8,
            0.3
        ],
        8: [
            0.4,
            0.0,
            0.2,
            0.3,
            0.0,
            0.1,
            0.2,
            0.0,
            98.2,
            0.6
        ],
        9: [
            0.1,
            0.0,
            0.0,
            0.2,
            0.3,
            0.1,
            0.0,
            0.1,
            0.4,
            98.8
        ]
    };

    // Actualizar el grid de píxeles
    updatePixelGrid(pixelPatterns[digit]);

    // Actualizar las barras de resultado
    updateResultBars(probabilities[digit], digit);
}

// Función para actualizar el grid de píxeles
function updatePixelGrid(pattern) {
    const grid = document.getElementById('pixelGrid');
    if (! grid) 
        return;
    


    grid.innerHTML = '';

    pattern.forEach(value => {
        const pixel = document.createElement('div');
        pixel.className = 'pixel';
        pixel.style.backgroundColor = `rgba(102, 126, 234, ${value})`;
        pixel.textContent = value.toFixed(1);
        grid.appendChild(pixel);
    });
}

// Función para actualizar las barras de resultado
function updateResultBars(probabilities, correctDigit) {
    const container = document.getElementById('resultBars');
    if (! container) 
        return;
    


    container.innerHTML = '';

    probabilities.forEach((prob, index) => {
        const barContainer = document.createElement('div');
        barContainer.style.margin = '8px 0';
        barContainer.innerHTML = `
            <div style="display: flex; align-items: center; margin-bottom: 5px;">
                <span style="width: 30px; font-weight: bold; color: ${
            index === correctDigit ? '#667eea' : '#666'
        };">${index}</span>
                <div class="result-bar" style="flex: 1; margin: 0 10px;">
                    <div class="result-fill" style="width: ${prob}%; background: ${
            index === correctDigit ? 'linear-gradient(90deg, #43e97b, #38f9d7)' : 'linear-gradient(90deg, #667eea, #764ba2)'
        }">
                        ${
            prob.toFixed(1)
        }%
                    </div>
                </div>
            </div>
        `;
        container.appendChild(barContainer);
    });
}

function resetDemo() { // Restaurar el grid de píxeles al patrón original del "2"
    generatePixelGrid();

    // Restaurar las barras de resultado al estado inicial
    generateResultBars();
}

// Redimensionar canvas cuando cambie el tamaño de ventana
window.addEventListener('resize', function () {
    setTimeout(() => {
        initializeCanvas();
        createNetworkVisualization();
    }, 100);
});


// Configurar selector de dígitos
function setupDigitSelector() {
    const digitButtons = document.querySelectorAll('.digit-btn');
    digitButtons.forEach(btn => {
        btn.addEventListener('click', function () {
            digitButtons.forEach(b => b.classList.remove('selected'));
            this.classList.add('selected');
            currentDigit = parseInt(this.dataset.digit);
            document.getElementById('selectedDigit').textContent = currentDigit;
        });
    });
}

// Funciones de dibujo
function startDrawing(e) {
    isDrawing = true;
    const canvas = e.target;
    const rect = canvas.getBoundingClientRect();
    const ctx = contexts[canvas.id];
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
}

function draw(e) {
    if (! isDrawing) 
        return;
    


    const canvas = e.target;
    const rect = canvas.getBoundingClientRect();
    const ctx = contexts[canvas.id];
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
}

function stopDrawing() {
    isDrawing = false;
}

function handleTouch(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent(e.type === 'touchstart' ? 'mousedown' : e.type === 'touchmove' ? 'mousemove' : 'mouseup', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    e.target.dispatchEvent(mouseEvent);
}

// Limpiar canvas
function clearCanvas(canvasId) {
    const canvas = document.getElementById(canvasId);
    const ctx = contexts[canvasId];
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// Crear modelo
function createModel() {
    model = tf.sequential({
        layers: [
            tf.layers.flatten(
                {
                    inputShape: [28, 28, 1]
                }
            ),
            tf.layers.dense(
                {units: 128, activation: 'relu'}
            ),
            tf.layers.dropout(
                {rate: 0.2}
            ),
            tf.layers.dense(
                {units: 64, activation: 'relu'}
            ),
            tf.layers.dropout(
                {rate: 0.2}
            ),
            tf.layers.dense(
                {units: 10, activation: 'softmax'}
            )
        ]
    });

    model.compile({optimizer: 'adam', loss: 'categoricalCrossentropy', metrics: ['accuracy']});

    console.log('Modelo creado');
    updateModelStatus('Creado - Listo para entrenar');
}

// Preprocesar imagen del canvas
function preprocessCanvas(canvasId) {
    const canvas = document.getElementById(canvasId);
    const ctx = contexts[canvasId];

    // Obtener datos de imagen
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    // Crear canvas temporal para redimensionar
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = 28;
    tempCanvas.height = 28;
    const tempCtx = tempCanvas.getContext('2d');

    // Redimensionar a 28x28
    tempCtx.drawImage(canvas, 0, 0, 28, 28);
    const resizedData = tempCtx.getImageData(0, 0, 28, 28);

    // Convertir a escala de grises y normalizar
    const tensor = tf.browser.fromPixels(resizedData, 1).cast('float32').div(255.0).sub(1.0).abs(); // Invertir colores (fondo negro, texto blanco)

    return tensor;
}

// Agregar muestra de entrenamiento
function addTrainingSample() {
    const tensor = preprocessCanvas('trainingCanvas');
    trainingData.push(tensor);

    // Crear etiqueta one-hot
    const label = tf.oneHot(currentDigit, 10);
    trainingLabels.push(label);

    // Actualizar contador
    const count = trainingData.length;
    document.getElementById('sampleCount').textContent = count;

    // Limpiar canvas
    clearCanvas('trainingCanvas');

    console.log(`Muestra agregada para dígito ${currentDigit}. Total: ${count}`);
}

// Entrenar modelo
async function trainModel() {
    if (trainingData.length < 10) {
        alert('Necesitas al menos 10 muestras para entrenar el modelo');
        return;
    }

    const trainBtn = document.getElementById('trainBtn');
    trainBtn.disabled = true;
    trainBtn.textContent = 'Entrenando...';

    const progressContainer = document.getElementById('trainingProgress');
    const progressBar = document.getElementById('progressBar');
    progressContainer.style.display = 'block';

    updateModelStatus('Entrenando...');

    try { // Preparar datos de entrenamiento
        const xs = tf.stack(trainingData);
        const ys = tf.stack(trainingLabels);

        // Entrenar modelo
        const history = await model.fit(xs, ys, {
            epochs: 50,
            batchSize: 32,
            validationSplit: 0.2,
            shuffle: true,
            callbacks: {
                onEpochEnd: (epoch, logs) => {
                    const progress = ((epoch + 1) / 50) * 100;
                    progressBar.style.width = `${progress}%`;

                    document.getElementById('epochs').textContent = epoch + 1;
                    document.getElementById('accuracy').textContent = (logs.acc * 100).toFixed(2) + '%';
                    document.getElementById('loss').textContent = logs.loss.toFixed(4);
                }
            }
        });

        modelTrained = true;
        updateModelStatus('Entrenado y listo');
        console.log('Modelo entrenado exitosamente');

        // Limpiar memoria
        xs.dispose();
        ys.dispose();

    } catch (error) {
        console.error('Error durante el entrenamiento:', error);
        updateModelStatus('Error en entrenamiento');
        alert('Error durante el entrenamiento: ' + error.message);
    } finally {
        trainBtn.disabled = false;
        trainBtn.textContent = 'Entrenar Modelo';
        progressContainer.style.display = 'none';
    }
}

// Predecir
async function predict() {
    if (! modelTrained) {
        alert('Primero debes entrenar el modelo');
        return;
    }

    try {
        const tensor = preprocessCanvas('predictionCanvas');
        const prediction = model.predict(tensor.expandDims(0));
        const probabilities = await prediction.data();

        // Encontrar el dígito con mayor probabilidad
        const predictedDigit = probabilities.indexOf(Math.max(... probabilities));
        const confidence = (Math.max(... probabilities) * 100).toFixed(2);

        // Mostrar resultado
        document.getElementById('predictionResult').innerHTML = `Predicción: <strong>${predictedDigit}</strong><br>Confianza: ${confidence}%`;

        // Actualizar barras de confianza
        updateConfidenceBars(probabilities);

        // Limpiar memoria
        tensor.dispose();
        prediction.dispose();

    } catch (error) {
        console.error('Error en predicción:', error);
        document.getElementById('predictionResult').textContent = 'Error en la predicción';
    }
}

// Actualizar barras de confianza
function updateConfidenceBars(probabilities = null) {
    const container = document.getElementById('confidenceBars');
    container.innerHTML = '';

    for (let i = 0; i < 10; i++) {
        const confidence = probabilities ? (probabilities[i] * 100) : 0;

        const item = document.createElement('div');
        item.className = 'confidence-item';

        item.innerHTML = `
            <span class="confidence-label">${i}</span>
            <div class="confidence-bar">
                <div class="confidence-fill" style="width: ${confidence}%"></div>
            </div>
            <span class="confidence-value">${
            confidence.toFixed(1)
        }%</span>
        `;

        container.appendChild(item);
    }
}

// Actualizar estado del modelo
function updateModelStatus(status) {
    document.getElementById('modelStatus').textContent = status;
}

// Reiniciar modelo
function resetModel() {
    if (confirm('¿Estás seguro de que quieres reiniciar el modelo? Se perderán todos los datos de entrenamiento.')) { // Limpiar datos de entrenamiento
        trainingData.forEach(tensor => tensor.dispose());
        trainingLabels.forEach(tensor => tensor.dispose());
        trainingData = [];
        trainingLabels = [];

        // Reiniciar modelo
        if (model) {
            model.dispose();
        }
        createModel();

        // Reiniciar UI
        document.getElementById('sampleCount').textContent = '0';
        document.getElementById('epochs').textContent = '0';
        document.getElementById('accuracy').textContent = 'N/A';
        document.getElementById('loss').textContent = 'N/A';
        document.getElementById('predictionResult').textContent = 'Dibuja un número y presiona "Predecir"';
        updateConfidenceBars();

        modelTrained = false;
        console.log('Modelo reiniciado');
    }
}

// Descargar modelo
async function downloadModel() {
    if (! modelTrained) {
        alert('Primero debes entrenar el modelo');
        return;
    }

    try {
        await model.save('downloads://mi-modelo-digitos');
        alert('Modelo descargado exitosamente');
    } catch (error) {
        console.error('Error al descargar:', error);
        alert('Error al descargar el modelo: ' + error.message);
    }
}
