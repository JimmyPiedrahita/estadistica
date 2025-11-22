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
