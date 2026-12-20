use std::fs;
use std::path::PathBuf;
use tauri::Manager;

fn data_file_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data directory: {e}"))?;
    fs::create_dir_all(&dir)
        .map_err(|e| format!("Failed to create app data directory: {e}"))?;
    Ok(dir.join("workspace.json"))
}

/// Loads the persisted workspace JSON string from the OS app data directory.
/// Returns an empty string if no data file exists yet.
#[tauri::command]
fn load_workspace_data(app: tauri::AppHandle) -> Result<String, String> {
    let path = data_file_path(&app)?;
    if !path.exists() {
        return Ok(String::new());
    }
    fs::read_to_string(&path).map_err(|e| format!("Failed to read workspace data: {e}"))
}

/// Saves the workspace JSON string to the OS app data directory.
#[tauri::command]
fn save_workspace_data(app: tauri::AppHandle, payload: String) -> Result<(), String> {
    let path = data_file_path(&app)?;
    let tmp_path = path.with_extension("json.tmp");
    fs::write(&tmp_path, payload).map_err(|e| format!("Failed to write temp data: {e}"))?;
    fs::rename(&tmp_path, &path).map_err(|e| format!("Failed to commit workspace data: {e}"))?;
    Ok(())
}

/// Returns the resolved data file path for display in Settings.
#[tauri::command]
fn get_data_path(app: tauri::AppHandle) -> Result<String, String> {
    let path = data_file_path(&app)?;
    Ok(path.to_string_lossy().into_owned())
}

#[derive(serde::Serialize)]
struct LocalFilePayload {
    name: String,
    path: String,
    size: u64,
    bytes: Vec<u8>,
}

/// Reads a local file from disk by path so the omnibar path editor can load it.
#[tauri::command]
fn read_local_file(path: String) -> Result<LocalFilePayload, String> {
    let p = std::path::PathBuf::from(&path);
    let meta = fs::metadata(&p).map_err(|e| format!("Cannot access file: {e}"))?;
    if meta.is_dir() {
        return Err("Path is a folder, not a file.".to_string());
    }
    let bytes = fs::read(&p).map_err(|e| format!("Failed to read file: {e}"))?;
    let name = p
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| path.clone());
    Ok(LocalFilePayload {
        name,
        path,
        size: meta.len(),
        bytes,
    })
}

/// Opens the native OS file picker and returns the full selected file path.
#[tauri::command]
fn pick_local_file() -> Option<String> {
    rfd::FileDialog::new()
        .pick_file()
        .map(|p| p.to_string_lossy().into_owned())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            load_workspace_data,
            save_workspace_data,
            get_data_path,
            read_local_file,
            pick_local_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
