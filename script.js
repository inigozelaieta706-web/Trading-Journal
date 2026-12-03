const STORAGE_KEY = "trading_journal_v1";

const monthNames = [
    "Enero", "Febrero", "Marzo", "Abril",
    "Mayo", "Junio", "Julio", "Agosto",
    "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

let trades = loadTrades();

let currentYear = new Date().getFullYear();
let chartYear = new Date().getFullYear();
let selectedMonth = new Date().getMonth();

const $ = id => document.getElementById(id);

// CARGAR DATOS GUARDADOS

function loadTrades() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        const data = saved ? JSON.parse(saved) : [];

        return Array.isArray(data)
            ? data.filter(t =>
                t &&
                typeof t.id === "string" &&
                typeof t.date === "string" &&
                Number.isFinite(Number(t.result)) &&
                typeof t.pair === "string" &&
                ["BUY", "SELL"].includes(t.direction)
            )
            : [];

    } catch (error) {
        console.error("Error leyendo los trades:", error);
        return [];
    }
}

// GUARDAR DATOS

function saveTrades() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(trades)
        );
    } catch (error) {
        alert("No se pudieron guardar los datos. Exporta una copia de seguridad.");
        console.error(error);
    }
}

// FUNCIONES AUXILIARES

function money(value) {
    return Number(value).toLocaleString("es-ES", {
        style: "currency",
        currency: "EUR"
    });
}

function getClass(value) {
    if (value > 0) return "positive";
    if (value < 0) return "negative";
    return "neutral";
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// OBTENER OPERACIONES POR AÑO

function getYearTrades() {
    return trades.filter(trade =>
        Number(trade.date.slice(0, 4)) === currentYear
    );
}

// OBTENER OPERACIONES POR MES

function getMonthTrades(month) {
    return getYearTrades().filter(trade =>
        Number(trade.date.slice(5, 7)) === month + 1
    );
}

// CAMBIAR DE AÑO DEL CALENDARIO

$("prevYear").addEventListener("click", () => {
    currentYear--;
    render();
});

$("nextYear").addEventListener("click", () => {
    currentYear++;
    render();
});

// CAMBIAR EL AÑO DEL GRÁFICO MENSUAL

$("chartPrevYear").addEventListener("click", () => {
    chartYear--;
    renderChart();
});

$("chartNextYear").addEventListener("click", () => {
    chartYear++;
    renderChart();
});

// CALENDARIO ANUAL

function renderCalendar() {
    $("currentYear").textContent = currentYear;

    const grid = $("monthsGrid");

    grid.innerHTML = monthNames.map((name, index) => {

        const monthTrades = getMonthTrades(index);

        const balance = monthTrades.reduce(
            (sum, trade) => sum + Number(trade.result),
            0
        );

        return `
            <button
                class="month-card ${selectedMonth === index ? "active" : ""}"
                data-month="${index}"
            >

                <div class="month-name">
                    ${name}
                </div>

                <div class="month-count">
                    ${monthTrades.length} operaciones
                </div>

                <div class="month-profit ${getClass(balance)}">
                    ${money(balance)}
                </div>

            </button>
        `;

    }).join("");

    grid.querySelectorAll(".month-card").forEach(card => {

        card.addEventListener("click", () => {

            selectedMonth = Number(card.dataset.month);

            render();

            $("tradesSection").scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        });

    });
}

// ESTADÍSTICAS

function renderStatistics() {

    const yearTrades = getYearTrades();

    const results = yearTrades.map(t => Number(t.result));

    const wins = results.filter(r => r > 0);
    const losses = results.filter(r => r < 0);

    const grossProfit = wins.reduce((a, b) => a + b, 0);
    const grossLoss = losses.reduce((a, b) => a + b, 0);

    const net = grossProfit + grossLoss;

    const total = results.length;

    const winRate = total === 0
        ? 0
        : (wins.length / (wins.length + losses.length || 1)) * 100;

    const average = total === 0 ? 0 : net / total;

    const best = total === 0 ? 0 : Math.max(...results);

    $("statsYear").textContent = currentYear;

    $("netProfit").textContent = money(net);
    $("netProfit").className = getClass(net);

    $("totalTrades").textContent = total;

    $("winningTrades").textContent = wins.length;
    $("winningTrades").className = "positive";

    $("losingTrades").textContent = losses.length;
    $("losingTrades").className = "negative";

    $("winningPercentage").textContent =
        winRate.toFixed(1) + "% de acierto";

    $("grossProfit").textContent = money(grossProfit);
    $("grossProfit").className = "positive";

    $("grossLoss").textContent = money(grossLoss);
    $("grossLoss").className = "negative";

    $("averageTrade").textContent = money(average);
    $("averageTrade").className = getClass(average);

    $("bestTrade").textContent = money(best);
    $("bestTrade").className = getClass(best);
}

// GRÁFICO MENSUAL CON HISTORIAL DE AÑOS

function renderChart() {

    $("chartCurrentYear").textContent = chartYear;

    // Obtener operaciones únicamente del año seleccionado
    const yearTrades = trades.filter(trade =>
        Number(trade.date.slice(0, 4)) === chartYear
    );

    // Calcular resultados de enero a diciembre
    const monthlyResults = monthNames.map((_, index) => {

        return yearTrades
            .filter(trade =>
                Number(trade.date.slice(5, 7)) === index + 1
            )
            .reduce(
                (sum, trade) => sum + Number(trade.result),
                0
            );

    });

    const max = Math.max(
        1,
        ...monthlyResults.map(Math.abs)
    );

    $("monthlyChart").innerHTML = monthlyResults.map((value, index) => {

        const height = value === 0
            ? 3
            : Math.max(5, (Math.abs(value) / max) * 100);

        return `
            <div class="chart-item">

                <div class="chart-value ${getClass(value)}">
                    ${value === 0 ? "—" : money(value)}
                </div>

                <div class="chart-bar-area">

                    <div
                        class="chart-bar ${value < 0 ? "loss" : ""}"
                        style="height: ${height}%"
                        title="${escapeHTML(money(value))}"
                    ></div>

                </div>

                <div class="chart-month">
                    ${monthNames[index].slice(0, 3)}
                </div>

            </div>
        `;

    }).join("");
}

// CONFIGURAR FECHA DEL FORMULARIO

function setupDateInput() {

    const input = $("tradeDate");

    const month = String(selectedMonth + 1).padStart(2, "0");

    const lastDay = new Date(
        currentYear,
        selectedMonth + 1,
        0
    ).getDate();

    const firstDate = `${currentYear}-${month}-01`;

    const lastDate = `${currentYear}-${month}-${lastDay}`;

    const today = new Date();

    const todayString = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    input.min = firstDate;
    input.max = lastDate;

    input.value =
        todayString >= firstDate && todayString <= lastDate
            ? todayString
            : firstDate;
}

// MOSTRAR OPERACIONES

function renderTrades() {

    const monthTrades = getMonthTrades(selectedMonth);

    $("selectedMonthTitle").textContent =
        monthNames[selectedMonth] + " " + currentYear;

    $("tradeCounter").textContent =
        monthTrades.length +
        (monthTrades.length === 1
            ? " operación"
            : " operaciones");

    const table = $("tradesTable");

    const empty = $("emptyMessage");

    empty.style.display =
        monthTrades.length ? "none" : "block";

    table.innerHTML = [...monthTrades]
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(trade => {

            const result = Number(trade.result);

            const date = new Date(trade.date + "T12:00:00")
                .toLocaleDateString("es-ES");

            return `
                <tr>

                    <td>${escapeHTML(date)}</td>

                    <td>
                        <strong>${escapeHTML(trade.pair)}</strong>
                    </td>

                    <td>${escapeHTML(trade.direction)}</td>

                    <td class="${getClass(result)}">
                        <strong>${money(result)}</strong>
                    </td>

                    <td>${escapeHTML(trade.notes || "—")}</td>

                    <td>
                        <button
                            class="delete-btn"
                            data-delete="${escapeHTML(trade.id)}"
                            title="Eliminar operación"
                        >×</button>
                    </td>

                </tr>
            `;

        }).join("");

    table.querySelectorAll("[data-delete]").forEach(button => {

        button.addEventListener("click", () => {
            deleteTrade(button.dataset.delete);
        });

    });
}

// AÑADIR NUEVA OPERACIÓN

$("tradeForm").addEventListener("submit", event => {

    event.preventDefault();

    const date = $("tradeDate").value;

    const pair = $("tradePair").value
        .trim()
        .toUpperCase();

    const direction = $("tradeDirection").value;

    const result = Number($("tradeResult").value);

    const notes = $("tradeNotes").value.trim();

    if (
        !date ||
        !pair ||
        !Number.isFinite(result) ||
        !["BUY", "SELL"].includes(direction)
    ) {
        alert("Comprueba los datos de la operación.");
        return;
    }

    if (
        Number(date.slice(0, 4)) !== currentYear ||
        Number(date.slice(5, 7)) !== selectedMonth + 1
    ) {
        alert("La fecha debe pertenecer al mes seleccionado.");
        return;
    }

    const trade = {

        id: crypto.randomUUID
            ? crypto.randomUUID()
            : String(Date.now()) + Math.random(),

        date,
        pair,
        direction,
        result,
        notes

    };

    trades.push(trade);

    saveTrades();

    $("tradeForm").reset();

    setupDateInput();

    render();

});

// ELIMINAR OPERACIÓN

function deleteTrade(id) {

    const confirmed = confirm(
        "¿Seguro que quieres eliminar esta operación?"
    );

    if (!confirmed) return;

    trades = trades.filter(trade => trade.id !== id);

    saveTrades();

    render();
}

// EXPORTAR DATOS

function exportData() {

    const backup = {

        application: "Trading Journal",

        version: 1,

        exportDate: new Date().toISOString(),

        trades

    };

    const blob = new Blob(
        [JSON.stringify(backup, null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = `trading-journal-${currentYear}.json`;

    link.click();

    URL.revokeObjectURL(url);
}

// IMPORTAR DATOS

$("importFile").addEventListener("change", async event => {

    const file = event.target.files[0];

    if (!file) return;

    try {

        const content = JSON.parse(await file.text());

        const imported = Array.isArray(content)
            ? content
            : content.trades;

        if (
            !Array.isArray(imported) ||
            !imported.every(t =>
                t &&
                typeof t.id === "string" &&
                /^\d{4}-\d{2}-\d{2}$/.test(t.date) &&
                Number.isFinite(Number(t.result)) &&
                typeof t.pair === "string" &&
                ["BUY", "SELL"].includes(t.direction)
            )
        ) {
            throw new Error("Formato de archivo incorrecto.");
        }

        const confirmed = confirm(
            "Importar sustituirá los datos actuales. " +
            "¿Has exportado antes una copia de seguridad?"
        );

        if (!confirmed) return;

        trades = imported.map(t => ({
            id: t.id,
            date: t.date,
            pair: t.pair,
            direction: t.direction,
            result: Number(t.result),
            notes: String(t.notes || "")
        }));

        saveTrades();

        render();

        alert("Datos importados correctamente.");

    } catch (error) {

        alert(
            "No se pudo importar el archivo. " +
            "Comprueba que sea válido."
        );

        console.error(error);

    } finally {

        event.target.value = "";

    }

});

// ACTUALIZAR TODA LA WEB

function render() {

    renderCalendar();

    renderStatistics();

    renderChart();

    renderTrades();

}

// INICIAR APLICACIÓN

setupDateInput();

render();