function calculateAndDisplayStats(data) {
    console.log("Calculando estadísticas...", data);
    
    // Mostrar metadatos (Ciudades y Operadores)
    displayMetadata(data);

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

function displayMetadata(data) {
    const container = document.getElementById('metadataContainer');
    if (!container) return;

    // Extract unique cities and operators
    // Intentamos buscar columnas que coincidan con 'Ciudad' u 'Operador' (case insensitive)
    const cities = new Set();
    const operators = new Set();

    data.forEach(row => {
        // Buscar claves que coincidan
        Object.keys(row).forEach(key => {
            const lowerKey = key.toLowerCase();
            if (lowerKey.includes('ciudad')) {
                cities.add(row[key]);
            }
            if (lowerKey.includes('operador')) {
                operators.add(row[key]);
            }
        });
    });

    const citiesList = Array.from(cities).filter(c => c).sort().join(', ');
    const operatorsList = Array.from(operators).filter(o => o).sort().join(', ');

    container.innerHTML = `
        <div class="card border-secondary mb-3">
            <div class="card-header bg-secondary text-white">Información General</div>
            <div class="card-body">
                <div class="mb-2">
                    <strong>Ciudades encontradas:</strong>
                    <p class="card-text">${citiesList || 'Ninguna'}</p>
                </div>
                <div>
                    <strong>Operadores encontrados:</strong>
                    <p class="card-text">${operatorsList || 'Ninguno'}</p>
                </div>
            </div>
        </div>
    `;
    container.classList.remove('d-none');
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
                        <h5 class="card-title">${min} s</h5>
                    </div>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card text-center border-danger mb-3">
                    <div class="card-header bg-danger text-white">Valor Máximo</div>
                    <div class="card-body">
                        <h5 class="card-title">${max} s</h5>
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

    // --- CÁLCULOS DE MEDIDAS DE TENDENCIA CENTRAL (DATOS AGRUPADOS) ---
    
    // Pre-calcular valores necesarios
    let currentAccumulatedFreq = 0;
    intervals.forEach(interval => {
        interval.mark = (interval.lower + interval.upper) / 2;
        currentAccumulatedFreq += interval.freq;
        interval.accumulatedFreq = currentAccumulatedFreq;
    });

    // 1. Media: Sum(fi * xi) / N
    let sumFiXi = intervals.reduce((acc, curr) => acc + (curr.freq * curr.mark), 0);
    const mean = sumFiXi / count;

    // 2. Mediana: Li + ((N/2 - Fi-1) / fi) * A
    const halfCount = count / 2;
    const medianClassIndex = intervals.findIndex(interval => interval.accumulatedFreq >= halfCount);
    const medianClass = intervals[medianClassIndex];
    const Li_median = medianClass.lower;
    const Fi_prev_median = medianClassIndex > 0 ? intervals[medianClassIndex - 1].accumulatedFreq : 0;
    const fi_median = medianClass.freq;
    // Evitar división por cero si fi_median es 0 (aunque raro en mediana)
    const median = fi_median === 0 ? Li_median : Li_median + ((halfCount - Fi_prev_median) / fi_median) * amplitude;

    // 3. Moda: Li + ((fi - fi-1) / ((fi - fi-1) + (fi - fi+1))) * A
    let maxFreq = -1;
    let modeClassIndex = -1;
    intervals.forEach((interval, index) => {
        if (interval.freq > maxFreq) {
            maxFreq = interval.freq;
            modeClassIndex = index;
        }
    });
    const modeClass = intervals[modeClassIndex];
    const Li_mode = modeClass.lower;
    const fi_mode = modeClass.freq;
    const fi_prev_mode = modeClassIndex > 0 ? intervals[modeClassIndex - 1].freq : 0;
    const fi_next_mode = modeClassIndex < intervals.length - 1 ? intervals[modeClassIndex + 1].freq : 0;
    
    const d1 = fi_mode - fi_prev_mode;
    const d2 = fi_mode - fi_next_mode;
    // Si d1+d2 es 0, evitar NaN
    const mode = (d1 + d2) === 0 ? Li_mode : Li_mode + (d1 / (d1 + d2)) * amplitude;

    // --- CÁLCULOS DE MEDIDAS DE DISPERSIÓN (DATOS AGRUPADOS) ---

    // 4. Varianza (Muestral): Sum(fi * (xi - mean)^2) / (n - 1)
    let sumFiDiffSq = intervals.reduce((acc, curr) => {
        const diff = curr.mark - mean;
        return acc + (curr.freq * Math.pow(diff, 2));
    }, 0);
    
    // Usamos n-1 para varianza muestral. Si count es 1, evitamos división por cero.
    const variance = count > 1 ? sumFiDiffSq / (count - 1) : 0;
    
    // 5. Desviación Estándar (Muestral)
    const stdDev = Math.sqrt(variance);

    // --- CÁLCULOS DE MEDIDAS DE FORMA (DATOS AGRUPADOS) ---

    // 6. Coeficiente de Sesgo de Pearson (Sk2): 3 * (Mean - Median) / StdDev
    const pearsonSkewness = stdDev === 0 ? 0 : (3 * (mean - median)) / stdDev;

    // 7. Coeficiente de Sesgo General (Fisher) - Muestral
    // G1 = [n / ((n-1)(n-2))] * Sum(fi * ((xi - mean)/s)^3)
    let sumFiDiffCubed = intervals.reduce((acc, curr) => {
        const diff = curr.mark - mean;
        return acc + (curr.freq * Math.pow(diff, 3));
    }, 0);

    let generalSkewness = 0;
    if (count > 2 && stdDev > 0) {
        const factor = count / ((count - 1) * (count - 2));
        generalSkewness = factor * (sumFiDiffCubed / Math.pow(stdDev, 3));
    }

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

    intervals.forEach((interval, index) => {
        const relativeFreq = interval.freq / count;
        
        // Formato del intervalo: [a, b) excepto el último que es [a, b]
        const bracketOpen = '[';
        const bracketClose = index === k - 1 ? ']' : ')';
        
        tableHTML += `
            <tr>
                <td>${bracketOpen}${interval.lower.toFixed(3)} - ${interval.upper.toFixed(3)}${bracketClose} s</td>
                <td>${interval.mark.toFixed(3)} s</td>
                <td>${interval.freq}</td>
                <td>${relativeFreq.toFixed(4)}</td>
                <td>${interval.accumulatedFreq}</td>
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

    // Agregar HTML del Histograma
    tableHTML += `
        <div class="card mt-4 border-primary">
            <div class="card-header bg-primary text-white">
                Histograma
            </div>
            <div class="card-body">
                <canvas id="histogramChart" width="400" height="200"></canvas>
            </div>
        </div>
    `;

    // Agregar HTML de las estadísticas
    tableHTML += `
        <div class="card mt-4 border-secondary">
            <div class="card-header bg-secondary text-white">
                Medidas de Tendencia Central (Datos Agrupados)
            </div>
            <div class="card-body">
                <div class="row">
                    <div class="col-md-4">
                        <div class="card h-100">
                            <div class="card-body">
                                <h5 class="card-title text-primary">Media (Promedio)</h5>
                                <h3 class="text-center my-3">${mean.toFixed(4)} s</h3>
                                <hr>
                                <div class="text-center mb-2">
                                    <strong>Fórmula:</strong>
                                    \\[ \\bar{x} = \\frac{\\sum f_i \\cdot x_i}{N} \\]
                                </div>
                                <small class="text-muted d-block mt-1 text-center">
                                    <strong>Cálculo:</strong> \\[ \\frac{${sumFiXi.toFixed(2)}}{${count}} \\]
                                </small>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="card h-100">
                            <div class="card-body">
                                <h5 class="card-title text-success">Mediana</h5>
                                <h3 class="text-center my-3">${median.toFixed(4)} s</h3>
                                <hr>
                                <div class="text-center mb-2">
                                    <strong>Fórmula:</strong>
                                    \\[ Me = L_i + \\frac{\\frac{N}{2} - F_{i-1}}{f_i} \\cdot A \\]
                                </div>
                                <small class="text-muted d-block mt-1 text-center">
                                    <strong>Cálculo:</strong>
                                    \\[ ${Li_median.toFixed(3)} + \\frac{${halfCount} - ${Fi_prev_median}}{${fi_median}} \\cdot ${amplitude.toFixed(3)} \\]
                                </small>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="card h-100">
                            <div class="card-body">
                                <h5 class="card-title text-danger">Moda</h5>
                                <h3 class="text-center my-3">${mode.toFixed(4)} s</h3>
                                <hr>
                                <div class="text-center mb-2">
                                    <strong>Fórmula:</strong>
                                    \\[ Mo = L_i + \\frac{f_i - f_{i-1}}{(f_i - f_{i-1}) + (f_i - f_{i+1})} \\cdot A \\]
                                </div>
                                <small class="text-muted d-block mt-1 text-center">
                                    <strong>Cálculo:</strong>
                                    \\[ ${Li_mode.toFixed(3)} + \\frac{${d1}}{${d1} + ${d2}} \\cdot ${amplitude.toFixed(3)} \\]
                                </small>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Agregar HTML de las medidas de dispersión
    tableHTML += `
        <div class="card mt-4 border-secondary">
            <div class="card-header bg-secondary text-white">
                Medidas de Dispersión (Datos Agrupados)
            </div>
            <div class="card-body">
                <div class="row justify-content-center">
                    <div class="col-md-6">
                        <div class="card h-100">
                            <div class="card-body">
                                <h5 class="card-title text-warning">Varianza (Muestral)</h5>
                                <h3 class="text-center my-3">${variance.toFixed(4)} s²</h3>
                                <hr>
                                <div class="text-center mb-2">
                                    <strong>Fórmula:</strong>
                                    \\[ s^2 = \\frac{\\sum f_i \\cdot (x_i - \\bar{x})^2}{n - 1} \\]
                                </div>
                                <small class="text-muted d-block mt-1 text-center">
                                    <strong>Cálculo:</strong>
                                    \\[ \\frac{${sumFiDiffSq.toFixed(2)}}{${count} - 1} \\]
                                </small>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="card h-100">
                            <div class="card-body">
                                <h5 class="card-title text-info">Desviación Estándar (Muestral)</h5>
                                <h3 class="text-center my-3">${stdDev.toFixed(4)} s</h3>
                                <hr>
                                <div class="text-center mb-2">
                                    <strong>Fórmula:</strong>
                                    \\[ s = \\sqrt{s^2} \\]
                                </div>
                                <small class="text-muted d-block mt-1 text-center">
                                    <strong>Cálculo:</strong>
                                    \\[ \\sqrt{${variance.toFixed(4)}} \\]
                                </small>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Agregar HTML de las medidas de forma
    tableHTML += `
        <div class="card mt-4 border-secondary">
            <div class="card-header bg-secondary text-white">
                Medidas de Forma (Asimetría)
            </div>
            <div class="card-body">
                <div class="row justify-content-center">
                    <div class="col-md-6">
                        <div class="card h-100">
                            <div class="card-body">
                                <h5 class="card-title" style="color: #6f42c1;">Coeficiente de Pearson (Sk₂)</h5>
                                <h3 class="text-center my-3">${pearsonSkewness.toFixed(4)}</h3>
                                <hr>
                                <div class="text-center mb-2">
                                    <strong>Fórmula:</strong>
                                    \\[ Sk_2 = \\frac{3(\\bar{x} - Me)}{s} \\]
                                </div>
                                <small class="text-muted d-block mt-1 text-center">
                                    <strong>Cálculo:</strong>
                                    \\[ \\frac{3(${mean.toFixed(4)} - ${median.toFixed(4)})}{${stdDev.toFixed(4)}} \\]
                                </small>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="card h-100">
                            <div class="card-body">
                                <h5 class="card-title" style="color: #fd7e14;">Coeficiente de Sesgo General (Fisher)</h5>
                                <h3 class="text-center my-3">${generalSkewness.toFixed(4)}</h3>
                                <hr>
                                <div class="text-center mb-2">
                                    <strong>Fórmula:</strong>
                                    \\[ G_1 = \\frac{n}{(n-1)(n-2)} \\sum f_i \\left(\\frac{x_i - \\bar{x}}{s}\\right)^3 \\]
                                </div>
                                <small class="text-muted d-block mt-1 text-center">
                                    <strong>Interpretación:</strong>
                                    ${generalSkewness > 0 ? 'Sesgo a la derecha (Positivo)' : (generalSkewness < 0 ? 'Sesgo a la izquierda (Negativo)' : 'Simétrica')}
                                </small>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    const container = document.getElementById('tableContainer');
    if (container) {
        container.innerHTML = tableHTML;
        container.classList.remove('d-none');
        // Renderizar MathJax
        if (window.MathJax) {
            window.MathJax.typesetPromise([container]);
        }

        // Generar Histograma con Chart.js
        const ctx = document.getElementById('histogramChart').getContext('2d');
        
        const labels = intervals.map((interval, index) => {
            const bracketOpen = '[';
            const bracketClose = index === k - 1 ? ']' : ')';
            return `${bracketOpen}${interval.lower.toFixed(3)} - ${interval.upper.toFixed(3)}${bracketClose}`;
        });
        
        const dataPoints = intervals.map(interval => interval.freq);

        new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Frecuencia Absoluta',
                    data: dataPoints,
                    backgroundColor: 'rgba(54, 162, 235, 0.6)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1,
                    barPercentage: 1.0,
                    categoryPercentage: 1.0
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Frecuencia'
                        },
                        ticks: {
                            stepSize: 1
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Intervalos (s)'
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: 'Histograma de Frecuencias'
                    }
                }
            }
        });
    }
}
