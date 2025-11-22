function calculateAndDisplayStats(data) {
    console.log("Calculando estadísticas...", data);
    
    // Filtrar filas que tengan la columna 'Valor'
    const values = data.map(row => row['Valor']).filter(val => val !== undefined && val !== null && val !== '');

    if (values.length === 0) {
        displayStats('-', '-', 0);
        return;
    }

    // Convertir a números
    const numericValues = values.map(val => {
        if (typeof val === 'number') return val;
        let strVal = val.toString();
        // Reemplazar coma por punto para decimales si es necesario
        strVal = strVal.replace(',', '.');
        return parseFloat(strVal);
    }).filter(val => !isNaN(val));

    if (numericValues.length === 0) {
        displayStats('-', '-', 0);
        return;
    }

    const min = Math.min(...numericValues);
    const max = Math.max(...numericValues);
    const count = numericValues.length;

    displayStats(min, max, count);
    generateFrequencyTable(numericValues, min, max, count);
}

function displayStats(min, max, count) {
    const container = document.getElementById('statsContainer');
    if (!container) return;
    
    container.innerHTML = `
        <div class="row mt-4">
            <div class="col-md-4">
                <div class="card text-center border-success mb-3">
                    <div class="card-header bg-success text-white">Valor Mínimo</div>
                    <div class="card-body">
                        <h5 class="card-title">${min}</h5>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card text-center border-danger mb-3">
                    <div class="card-header bg-danger text-white">Valor Máximo</div>
                    <div class="card-body">
                        <h5 class="card-title">${max}</h5>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card text-center border-primary mb-3">
                    <div class="card-header bg-primary text-white">Total Registros</div>
                    <div class="card-body">
                        <h5 class="card-title">${count}</h5>
                    </div>
                </div>
            </div>
        </div>
    `;
    container.classList.remove('d-none');
}

function generateFrequencyTable(values, min, max, count) {
    // Fórmula de Sturges: k = 1 + 3.322 * log10(N)
    const k = Math.ceil(1 + 3.322 * Math.log10(count));
    const range = max - min;
    const amplitude = range / k;

    let intervals = [];
    let currentLower = min;

    for (let i = 0; i < k; i++) {
        let currentUpper = currentLower + amplitude;
        intervals.push({
            lower: currentLower,
            upper: currentUpper,
            freq: 0
        });
        currentLower = currentUpper;
    }

    // Contar frecuencias
    values.forEach(val => {
        for (let i = 0; i < k; i++) {
            let interval = intervals[i];
            // Para el último intervalo, incluimos el límite superior
            if (i === k - 1) {
                // Usamos una pequeña tolerancia para errores de punto flotante
                if (val >= interval.lower && val <= interval.upper + 0.00001) {
                    interval.freq++;
                    break;
                }
            } else {
                if (val >= interval.lower && val < interval.upper) {
                    interval.freq++;
                    break;
                }
            }
        }
    });

    // Generar HTML de la tabla
    let tableHTML = `
        <div class="card border-info">
            <div class="card-header bg-info text-white">
                Tabla de Frecuencias (Sturges: k=${k}, A=${amplitude.toFixed(4)})
            </div>
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table table-striped table-hover text-center">
                        <thead class="table-dark">
                            <tr>
                                <th>Clase (Intervalo)</th>
                                <th>Marca de Clase (xi)</th>
                                <th>Frecuencia Absoluta (fi)</th>
                                <th>Frecuencia Relativa (hi)</th>
                                <th>Frecuencia Acumulada (Fi)</th>
                            </tr>
                        </thead>
                        <tbody>
    `;

    let accumulatedFreq = 0;
    intervals.forEach((interval, index) => {
        accumulatedFreq += interval.freq;
        const relativeFreq = interval.freq / count;
        const mark = (interval.lower + interval.upper) / 2;
        
        // Formato del intervalo: [a, b) excepto el último que es [a, b]
        const bracketOpen = '[';
        const bracketClose = index === k - 1 ? ']' : ')';
        
        tableHTML += `
            <tr>
                <td>${bracketOpen}${interval.lower.toFixed(3)} - ${interval.upper.toFixed(3)}${bracketClose}</td>
                <td>${mark.toFixed(3)}</td>
                <td>${interval.freq}</td>
                <td>${relativeFreq.toFixed(4)}</td>
                <td>${accumulatedFreq}</td>
            </tr>
        `;
    });

    tableHTML += `
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('tableContainer');
    if (container) {
        container.innerHTML = tableHTML;
        container.classList.remove('d-none');
    }
}
