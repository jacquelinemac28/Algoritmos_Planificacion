let selectedAlgorithm = null;
const QUANTUM = 2; // segundos para Round Robin
const QUEUE_X = 20;
const QUEUE_Y = 40;
const QUEUE_GAP = 55;
let visualQueue = [];

const cards = document.querySelectorAll('.info-card');

// ================= TABLA =================
function fillProcessTable() {
    const tbody = document.getElementById("process-table-body");
    tbody.innerHTML = "";

    processes.forEach(proc => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${proc.id}</td>
            <td>${proc.nombre}</td>
            <td>${proc.tiempo}</td>
            <td>${proc.prioridad}</td>
        `;
        tbody.appendChild(tr);
    });
}

// ================= INFO ALGORITMO =================
function updateAlgorithmInfo(alg) {
    document.getElementById("algorithm-name").textContent = alg;
    document.querySelector("#descripcion p").textContent =
        algorithmsInfo[alg].descripcion;

    const paras = document.querySelectorAll("#ventajas-list p");
    paras[0].textContent = algorithmsInfo[alg].ventajas;
    paras[1].textContent = algorithmsInfo[alg].desventajas;
}

// ================= BOTONES =================
function setupAlgorithmButtons() {
    document.querySelectorAll(".btn-algorithm").forEach(btn => {
        btn.addEventListener("click", () => {
            selectedAlgorithm = btn.dataset.alg;
            updateAlgorithmInfo(selectedAlgorithm);
        });
    });
}

// ================= CLIENTE =================
function createClientElement(proc) {
    const div = document.createElement("div");
    div.className = "client";
    div.style.left = QUEUE_X + "px";

    div.innerHTML = `
        <span class="client-name">${proc.nombre+proc.prioridad}</span>
        <img src="${proc.imagen}" class="client-img">
        <span class="client-time">${proc.tiempo}s</span>

        <div class="progress-bar">
            <div class="progress-fill"></div>
        </div>
    `;
    return div;
}

function renderQueue(queue, area) {
    const cpu = document.getElementById("cpu");
    const cpuRect = cpu.getBoundingClientRect();
    const areaRect = area.getBoundingClientRect();

    const cpuX = cpuRect.left - areaRect.left - 80;

    queue.forEach((client, index) => {
        client.style.transition = "none"; // no animar fila
        client.style.bottom = QUEUE_Y + "px";
        client.style.left = (cpuX - index * QUEUE_GAP) + "px";
    });
}

// ================= MOVIMIENTO =================
function moveClientToCPU(client, time) {
    return new Promise(resolve => {
        const cpu = document.getElementById("cpu");
        const cpuRect = cpu.getBoundingClientRect();
        const areaRect = document
            .getElementById("animation-area")
            .getBoundingClientRect();

        const targetLeft = cpuRect.left - areaRect.left - 30;

        const progress = client.querySelector(".progress-fill");
        progress.style.transition = "none";
        progress.style.width = "0%";

        requestAnimationFrame(() => {
            progress.style.transition = `width ${time}s linear`;
            progress.style.width = "100%";
        });

        client.classList.add("executing");
        client.style.transition = `left ${time}s linear`;
        client.style.left = targetLeft + "px";

        setTimeout(() => {
            client.classList.remove("executing");
            resolve();
        }, time * 1000);
    });
}

function animateProgress(client, time) {
    const fill = client.querySelector(".progress-fill");
    if (!fill) return;

    fill.style.transition = "none";
    fill.style.width = "0%";

    requestAnimationFrame(() => {
        fill.style.transition = `width ${time}s linear`;
        fill.style.width = "100%";
    });
}

// ================= ALGORITMOS SIMPLES =================
async function runSimpleAlgorithm(queue) {
    const area = document.getElementById("animation-area");
    let visualQueue = [];

    // Crear fila inicial
    for (let proc of queue) {
        const client = createClientElement(proc);
        area.appendChild(client);
        visualQueue.push(client);
    }

    renderQueue(visualQueue, area);

    // Ejecutar uno por uno
    for (let i = 0; i < queue.length; i++) {
        const client = visualQueue.shift();
        const proc = queue[i];

        client.classList.add("executing");
        animateProgress(client, proc.tiempo);

        await moveClientToCPU(client, proc.tiempo);

        client.classList.remove("executing");
        client.remove();

        renderQueue(visualQueue, area);
    }
}

// ================= ROUND ROBIN =================
async function runRoundRobin(queue) {
    const area = document.getElementById("animation-area");

    let cola = queue.map(p => ({ ...p }));
    let visualQueue = [];

    // Crear fila inicial
    for (let proc of cola) {
        const client = createClientElement(proc);
        area.appendChild(client);
        visualQueue.push({ proc, client });
    }

    renderQueue(visualQueue.map(v => v.client), area);

    while (visualQueue.length > 0) {
        const current = visualQueue.shift();
        const { proc, client } = current;

        const execTime = Math.min(proc.tiempo, QUANTUM);

        // Mostrar quantum
        client.querySelector(".client-time").textContent = `Q: ${execTime}s`;

        client.classList.add("executing");
        animateProgress(client, execTime);

        await moveClientToCPU(client, execTime);

        client.classList.remove("executing");

        proc.tiempo -= execTime;

        if (proc.tiempo > 0) {
            // Reiniciar barra
            const fill = client.querySelector(".progress-fill");
            fill.style.transition = "none";
            fill.style.width = "0%";

            // Actualizar tiempo restante
            client.querySelector(".client-time").textContent = `${proc.tiempo}s`;

            visualQueue.push({ proc, client });
        } else {
            client.remove();
        }

        renderQueue(visualQueue.map(v => v.client), area);
    }
}

// ================= START =================
document.getElementById("start-simulation").addEventListener("click", async () => {
    if (!selectedAlgorithm) {
        alert("Selecciona un algoritmo primero");
        return;
    }

    const area = document.getElementById("animation-area");
    area.querySelectorAll(".client").forEach(c => c.remove());

    let queue = [...processes];

    if (selectedAlgorithm === "SFJ") {
        queue.sort((a, b) => a.tiempo - b.tiempo);
    }

    if (selectedAlgorithm === "PRIORIDAD") {
        queue.sort((a, b) => a.prioridad - b.prioridad);
    }

    if (selectedAlgorithm === "POLITICA") {
        queue.sort((a, b) =>
            a.prioridad - b.prioridad || a.tiempo - b.tiempo
        );
    }

    if (selectedAlgorithm === "RR") {
        await runRoundRobin(queue);
    } else {
        await runSimpleAlgorithm(queue);
    }
});



// ================= INIT =================
document.addEventListener("DOMContentLoaded", () => {
    fillProcessTable();
    setupAlgorithmButtons();
});