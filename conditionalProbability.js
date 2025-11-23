
function initConditionalProbability(data) {
    const container = document.getElementById('conditionalProbabilityContainer');
    if (!container) return;

    // Extract unique cities and operators
    const cities = new Set();
    const operators = new Set();

    data.forEach(row => {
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

    const citiesList = Array.from(cities).filter(c => c).sort();
    const operatorsList = Array.from(operators).filter(o => o).sort();

    // Create UI
    container.innerHTML = `
        <div class="card border-warning mb-3">
            <div class="card-header bg-warning text-dark">Probabilidad Condicional P(B|A)</div>
            <div class="card-body">
                <p>Calcular la probabilidad de que ocurra el evento B (Tiempo de carga) dado que ocurrió el evento A (Ciudad u Operador).</p>
                
                <div class="row">
                    <div class="col-md-6">
                        <h5>Evento A (Condición)</h5>
                        <div class="mb-3">
                            <label for="eventAType" class="form-label">Tipo de Evento A</label>
                            <select class="form-select" id="eventAType">
                                <option value="operator">Operador</option>
                                <option value="city">Ciudad</option>
                            </select>
                        </div>
                        <div class="mb-3">
                            <label for="eventAValue" class="form-label">Valor de A</label>
                            <select class="form-select" id="eventAValue">
                                <!-- Options will be populated dynamically -->
                            </select>
                        </div>
                    </div>
                    <div class="col-md-6">
                        <h5>Evento B (Objetivo - Tiempo de Carga)</h5>
                        <div class="mb-3">
                            <label for="eventBOperator" class="form-label">Condición</label>
                            <select class="form-select" id="eventBOperator">
                                <option value=">">Mayor que (>)</option>
                                <option value="<">Menor que (<)</option>
                                <option value=">=">Mayor o igual que (>=)</option>
                                <option value="<=">Menor o igual que (<=)</option>
                            </select>
                        </div>
                        <div class="mb-3">
                            <label for="eventBValue" class="form-label">Valor (segundos)</label>
                            <input type="number" class="form-control" id="eventBValue" step="0.1" value="10">
                        </div>
                    </div>
                </div>

                <button class="btn btn-primary" id="calculateProbBtn">Calcular Probabilidad</button>

                <div id="probResult" class="mt-3 d-none">
                    <div class="alert alert-success">
                        <h4 class="alert-heading">Resultado:</h4>
                        <p id="probResultText" class="mb-0"></p>
                        <hr>
                        <p class="mb-0" id="probFormula"></p>
                    </div>
                </div>
            </div>
        </div>
    `;
    container.classList.remove('d-none');

    const eventATypeSelect = document.getElementById('eventAType');
    const eventAValueSelect = document.getElementById('eventAValue');
    const calculateBtn = document.getElementById('calculateProbBtn');

    // Populate Event A Value dropdown based on Type
    function updateEventAValues() {
        const type = eventATypeSelect.value;
        eventAValueSelect.innerHTML = '';
        
        const list = type === 'operator' ? operatorsList : citiesList;
        
        list.forEach(item => {
            const option = document.createElement('option');
            option.value = item;
            option.textContent = item;
            eventAValueSelect.appendChild(option);
        });
    }

    eventATypeSelect.addEventListener('change', updateEventAValues);
    
    // Initial population
    updateEventAValues();

    // Calculate logic
    calculateBtn.addEventListener('click', () => {
        const typeA = eventATypeSelect.value;
        const valueA = eventAValueSelect.value;
        const operatorB = document.getElementById('eventBOperator').value;
        const valueB = parseFloat(document.getElementById('eventBValue').value);

        if (!valueA || isNaN(valueB)) {
            alert('Por favor seleccione valores válidos.');
            return;
        }

        // Filter data for Event A (P(A))
        const eventAData = data.filter(row => {
            let rowValue;
            // Find the correct column
            Object.keys(row).forEach(key => {
                const lowerKey = key.toLowerCase();
                if (typeA === 'operator' && lowerKey.includes('operador')) {
                    rowValue = row[key];
                } else if (typeA === 'city' && lowerKey.includes('ciudad')) {
                    rowValue = row[key];
                }
            });
            return rowValue === valueA;
        });

        const countA = eventAData.length;

        if (countA === 0) {
            document.getElementById('probResult').classList.remove('d-none');
            document.getElementById('probResultText').textContent = `No hay registros para el evento A (${typeA} = ${valueA}). Probabilidad indefinida.`;
            document.getElementById('probFormula').textContent = '';
            return;
        }

        // Filter data for Event A AND Event B (P(A and B))
        // We filter from eventAData, which already satisfies A
        const eventAandBData = eventAData.filter(row => {
            let val = row['Valor'];
            if (val === undefined || val === null || val === '') return false;
            
            if (typeof val !== 'number') {
                val = parseFloat(val.toString().replace(',', '.'));
            }
            if (isNaN(val)) return false;

            switch (operatorB) {
                case '>': return val > valueB;
                case '<': return val < valueB;
                case '>=': return val >= valueB;
                case '<=': return val <= valueB;
                default: return false;
            }
        });

        const countAandB = eventAandBData.length;
        const probability = countAandB / countA;

        const resultDiv = document.getElementById('probResult');
        const resultText = document.getElementById('probResultText');
        const formulaText = document.getElementById('probFormula');

        resultDiv.classList.remove('d-none');
        resultText.textContent = `La probabilidad es ${(probability * 100).toFixed(2)}% (${countAandB} de ${countA} casos)`;
        
        // MathJax formula
        const typeALabel = typeA === 'operator' ? 'Operador' : 'Ciudad';
        const operatorBSymbol = operatorB.replace('>', '\\gt').replace('<', '\\lt').replace('>=', '\\ge').replace('<=', '\\le');
        
        formulaText.innerHTML = `
            \\[ P(B|A) = \\frac{P(A \\cap B)}{P(A)} = \\frac{\\text{Casos donde } (${typeALabel}="${valueA}" \\text{ y } \\text{Tiempo} ${operatorBSymbol} ${valueB})}{\\text{Casos donde } ${typeALabel}="${valueA}"} = \\frac{${countAandB}}{${countA}} = ${probability.toFixed(4)} \\]
        `;
        
        if (window.MathJax) {
            window.MathJax.typesetPromise([resultDiv]);
        }
    });
}
