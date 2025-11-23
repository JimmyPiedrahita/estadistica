document.getElementById('excelFile').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const statusMessage = document.getElementById('statusMessage');
    statusMessage.classList.remove('d-none');
    statusMessage.className = 'alert alert-info';
    statusMessage.textContent = 'Leyendo archivo...';

    const reader = new FileReader();

    reader.onload = function(e) {
        try {
            const data = e.target.result;
            
            // Leer el archivo como ArrayBuffer
            const workbook = XLSX.read(data, {
                type: 'array'
            });

            // Procesar la primera hoja (o iterar si se prefiere)
            workbook.SheetNames.forEach(function(sheetName) {
                const worksheet = workbook.Sheets[sheetName];
                
                // IMPORTANTE: Usamos raw: false para obtener el valor formateado (string) tal cual se ve en Excel
                // Esto evita que SheetJS interprete "1,8688" como "18688" o haga conversiones numéricas automáticas no deseadas
                const jsonData = XLSX.utils.sheet_to_json(worksheet, {
                    raw: false
                });

                // Calcular y mostrar estadísticas
                calculateAndDisplayStats(jsonData);

                // Inicializar Probabilidad Condicional
                if (typeof initConditionalProbability === 'function') {
                    initConditionalProbability(jsonData);
                }
            });

            statusMessage.className = 'alert alert-success';
            statusMessage.textContent = 'Archivo procesado correctamente.';
        } catch (error) {
            console.error('Error al procesar el Excel:', error);
            statusMessage.className = 'alert alert-danger';
            statusMessage.textContent = 'Error al procesar el archivo Excel: ' + error.message;
        }
    };

    reader.onerror = function(ex) {
        console.error('Error de lectura:', ex);
        statusMessage.className = 'alert alert-danger';
        statusMessage.textContent = 'Error al leer el archivo físico.';
    };

    reader.readAsArrayBuffer(file);
});
