// === Variables y estructuras ===
let selectedFiles = []; // archivos múltiples
let mainFile = null;    // archivo principal (uno)
let activitiesWithFiles = new Map(); // activityId -> array de file-like items {name, file(blob)|url}
let activityCounter = 0;
let totalFilesCounter = 0;

// Utilidad para actualizar contadores en UI
function updateCounters() {
    document.getElementById("activityCount").textContent = activityCounter;
    document.getElementById("fileCount").textContent = totalFilesCounter;
}

// ---- LOGO ----
function uploadLogo(){ document.getElementById("logoInput").click(); }
function handleLogoUpload(event){
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
        document.getElementById("logoContainer").innerHTML = `
            <img src="${e.target.result}" class="logo-image" style="width:100%;height:100%;object-fit:cover;border-radius:10px">
            <button class="upload-logo-btn" onclick="uploadLogo()">Cambiar</button>
        `;
    };
    reader.readAsDataURL(file);
}

// ---- Mostrar / Ocultar formulario ----
function showAddActivityForm(){
    document.getElementById("addActivityForm").classList.remove("hidden");
    document.getElementById("emptyState").style.display = "none";
    selectedFiles = []; mainFile = null;
    document.getElementById("selectedFilesList").innerHTML = "";
    document.getElementById("mainFileName").innerHTML = "";
    document.getElementById("activityLink").value = "";
}
function hideAddActivityForm(){
    document.getElementById("addActivityForm").classList.add("hidden");
    if (document.getElementById("activitiesList").children.length === 0){
        document.getElementById("emptyState").style.display = "block";
    }
}

// ---- Manejo de archivos múltiples ----
function displaySelectedFiles(event){
    selectedFiles = Array.from(event.target.files);
    const list = document.getElementById("selectedFilesList");
    list.innerHTML = "";
    selectedFiles.forEach((file, index) => {
        const div = document.createElement("div");
        div.className = "file-item";
        div.innerHTML = `📎 ${file.name} <button class="remove-file" onclick="removeFile(${index})">×</button>`;
        list.appendChild(div);
    });
}
function removeFile(index){
    selectedFiles.splice(index,1);
    const dt = new DataTransfer();
    selectedFiles.forEach(f => dt.items.add(f));
    document.getElementById("activityFiles").files = dt.files;
    displaySelectedFiles({ target: { files: dt.files } });
}

// ---- Archivo principal (uno) ----
function selectMainFile(event){
    mainFile = event.target.files[0] || null;
    document.getElementById("mainFileName").innerHTML = mainFile ? `📄 ${mainFile.name} <button class="btn-small" onclick="clearMainFile()">Quitar</button>` : "";
}
function clearMainFile(){ mainFile = null; document.getElementById("activityFileSingle").value = ""; document.getElementById("mainFileName").innerHTML = ""; }

// ---- Usar archivo ejemplo (ruta subida en el entorno) ----
// La ruta que se subió al entorno se muestra aquí para pruebas.
// Ruta local del ejemplo: /mnt/data/cf6b816d-022a-42a5-9102-32b123015f8b.png
let exampleFileUrl = "/mnt/data/cf6b816d-022a-42a5-9102-32b123015f8b.png";
function useExampleFile(){
    // guardamos como 'url-file' en mainFile (no es un File blob)
    mainFile = { name: "INFORME_OCTUBRE-1.png (ejemplo)", url: exampleFileUrl, isUrl:true };
    document.getElementById("mainFileName").innerHTML = `📄 ${mainFile.name} <button class="btn-small" onclick="clearMainFile()">Quitar</button>`;
}

// ---- Agregar actividad ----
function addActivity(){
    const date = document.getElementById("activityDate").value;
    const title = document.getElementById("activityTitle").value.trim();
    const desc = document.getElementById("activityDesc").value.trim();
    const type = document.getElementById("activityType").value;
    const link = document.getElementById("activityLink").value.trim();

    if (!date || !title) {
        alert("Por favor completa fecha y título.");
        return;
    }

    // Crear id
    const activityId = "act_" + Date.now();

    // Crear lista combinada de archivos (objetos uniformes {name, file, url?, isUrl?})
    let allFiles = [];

    // archivos múltiples (File objects)
    selectedFiles.forEach(f => allFiles.push({ name: f.name, file: f }));

    // mainFile puede ser File (blob) o un objeto con url (isUrl)
    if (mainFile) {
        if (mainFile.isUrl) {
            allFiles.push({ name: mainFile.name, url: mainFile.url, isUrl: true });
        } else {
            // si es un File real
            allFiles.push({ name: mainFile.name || mainFile.fileName || mainFile.name, file: mainFile.isUrl ? null : mainFile });
        }
    }

    // Guardar en mapa para descarga futura
    activitiesWithFiles.set(activityId, allFiles);

    // aumentar contadores
    activityCounter++;
    totalFilesCounter += allFiles.length;
    updateCounters();

    // Generar html de archivos
    let filesHTML = "";
    if (allFiles.length > 0) {
        filesHTML = `<div class="activity-files">`;
        allFiles.forEach((fItem, idx) => {
            // si es url (ejemplo o enlace a nube), mostramos botón que abre url
            if (fItem.isUrl && fItem.url) {
                filesHTML += `
                    <div class="file-card">
                        <div class="file-name">${fItem.name}</div>
                        <a class="download-btn" href="${fItem.url}" target="_blank" rel="noopener">Abrir</a>
                    </div>`;
            } else {
                // archivo local blob -> permitimos descarga desde blob
                filesHTML += `
                    <div class="file-card">
                        <div class="file-name">${fItem.name}</div>
                        <button class="download-btn" onclick="downloadFile('${activityId}', ${idx})">⬇️ Descargar</button>
                    </div>`;
            }
        });
        filesHTML += `</div>`;
    }

    // link en la nube (si existe)
    let linkHTML = "";
    if (link !== "") {
        // normalizar: si no tiene protocolo, agregar http
        let normalized = link;
        if (!/^https?:\/\//i.test(normalized)) normalized = "https://" + normalized;
        linkHTML = `<div style="margin-top:8px;"><a class="cloud-link" href="${normalized}" target="_blank" rel="noopener">📄 Ver documento en la nube</a></div>`;
    }

    // ICON mapping (básico)
    const icons = {
        "Evaluación":"📝","Proyecto":"📊","Reunión":"👥","Presentación":"🎯","Tarea":"📚","Evento":"🎉","Informe":"📋"
    };

    const activityHTML = `
        <div class="activity-item" data-activity-id="${activityId}" data-date="${date}">
            <div class="activity-icon">${icons[type] || "📌"}</div>
            <div class="activity-content">
                <div class="activity-date">${date}</div>
                <div class="activity-title">${escapeHtml(title)}</div>
                <div class="activity-details">${escapeHtml(desc)}</div>
                ${filesHTML}
                ${linkHTML}
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end;">
                <button class="btn-small" onclick="editActivity('${activityId}')">✎</button>
                <button class="btn-small" onclick="deleteActivityById('${activityId}', this)">🗑️</button>
            </div>
        </div>
    `;

    const list = document.getElementById("activitiesList");
    const temp = document.createElement("div");
    temp.innerHTML = activityHTML;
    const node = temp.firstElementChild;
    list.prepend(node);

    // limpiar form
    hideAddActivityForm();
}

// utilidad para escapar html en strings
function escapeHtml(str){
    if(!str) return "";
    return str.replace(/[&<>"']/g, function(m){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]); });
}

// ---- Descargar archivo ----
function downloadFile(activityId, index){
    const arr = activitiesWithFiles.get(activityId);
    if (!arr || !arr[index]) return alert("Archivo no encontrado.");
    const item = arr[index];

    if (item.isUrl && item.url) {
        // abrir url en nueva pestaña
        window.open(item.url, "_blank");
        return;
    }

    // si es blob file
    const file = item.file;
    if (!file) return alert("Archivo no disponible para descargar.");
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = item.name || "archivo";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

// ---- Eliminar actividad ----
function deleteActivityById(activityId, btnElem){
    if (!confirm("¿Seguro eliminar esta actividad?")) return;
    // quitar contadores
    const arr = activitiesWithFiles.get(activityId) || [];
    totalFilesCounter -= arr.length;
    activitiesWithFiles.delete(activityId);

    // remover del DOM
    const elem = btnElem.closest(".activity-item");
    if (elem) elem.remove();

    activityCounter = Math.max(0, activityCounter-1);
    updateCounters();
}

// ---- Editar actividad (simple: copiar datos al formulario) ----
function editActivity(activityId){
    const elem = document.querySelector(`[data-activity-id="${activityId}"]`);
    if (!elem) return alert("No se encontró la actividad para editar.");
    // extraer valores visibles (no persistimos toda la estructura de edición compleja)
    const title = elem.querySelector(".activity-title").textContent;
    const desc = elem.querySelector(".activity-details").textContent;
    const date = elem.getAttribute("data-date");
    document.getElementById("activityDate").value = date;
    document.getElementById("activityTitle").value = title;
    document.getElementById("activityDesc").value = desc;
    // Abrir formulario para editar (nota: actualmente no sustituye la anterior, solo ayuda a re-crear)
    showAddActivityForm();
    window.scrollTo({top:0, behavior:'smooth'});
}

// ---- Generar PDF (sencillo: imprimir la página o usar Print to PDF del navegador) ----
function generatePDF(){
    // opción simple: abrir diálogo de impresión para guardar como PDF
    window.print();
}

// ---- Init ----
window.addEventListener("load", () => {
    if (document.getElementById("activitiesList").children.length === 0){
        document.getElementById("emptyState").style.display = "block";
    }
    updateCounters();
});
