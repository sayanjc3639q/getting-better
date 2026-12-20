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

#[tauri::command]
async fn mongo_test_connection(uri: String) -> Result<String, String> {
    let client = mongodb::Client::with_uri_str(&uri)
        .await
        .map_err(|e| format!("Invalid MongoDB URI: {e}"))?;
    client
        .database("admin")
        .run_command(mongodb::bson::doc! { "ping": 1 })
        .await
        .map_err(|e| format!("MongoDB ping failed: {e}"))?;
    Ok("Connected to MongoDB Atlas!".to_string())
}

#[tauri::command]
async fn mongo_save_snapshot(
    uri: String,
    profile_id: String,
    profile_name: String,
    payload: String,
) -> Result<String, String> {
    let client = mongodb::Client::with_uri_str(&uri)
        .await
        .map_err(|e| format!("Invalid MongoDB URI: {e}"))?;
    let coll = client
        .database("getting_better")
        .collection::<mongodb::bson::Document>("versions");
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    let doc = mongodb::bson::doc! {
        "profile_id": profile_id,
        "profile_name": profile_name,
        "payload": payload,
        "created_at_unix": now,
    };
    coll.insert_one(doc)
        .await
        .map_err(|e| format!("Failed to save snapshot: {e}"))?;
    Ok("Version snapshot saved to MongoDB Atlas.".to_string())
}

#[tauri::command]
fn save_local_plugin(
    app: tauri::AppHandle,
    plugin_id: String,
    payload: String,
) -> Result<String, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data dir: {e}"))?
        .join("plugins")
        .join(&plugin_id);
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create plugin dir: {e}"))?;
    let file_path = dir.join("plugin.json");
    fs::write(&file_path, payload).map_err(|e| format!("Failed to save plugin: {e}"))?;
    Ok(file_path.to_string_lossy().into_owned())
}

#[tauri::command]
fn remove_local_plugin(app: tauri::AppHandle, plugin_id: String) -> Result<(), String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data dir: {e}"))?
        .join("plugins")
        .join(&plugin_id);
    if dir.exists() {
        fs::remove_dir_all(&dir).map_err(|e| format!("Failed to remove plugin: {e}"))?;
    }
    Ok(())
}

#[tauri::command]
fn set_glass_effect(webview: tauri::WebviewWindow, enabled: bool) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        if enabled {
            let _ = webview.set_background_color(Some(tauri::window::Color(0, 0, 0, 0)));
            let _ = window_vibrancy::apply_acrylic(&webview, Some((255, 255, 255, 10)));
        } else {
            let _ = webview.set_background_color(None);
            let _ = window_vibrancy::clear_acrylic(&webview);
        }
    }
    #[cfg(target_os = "macos")]
    {
        if enabled {
            let _ = webview.set_background_color(Some(tauri::window::Color(0, 0, 0, 0)));
            let _ = window_vibrancy::apply_vibrancy(
                &webview,
                window_vibrancy::NSVisualEffectMaterial::HudWindow,
                None,
                None,
            );
        } else {
            let _ = webview.set_background_color(None);
            let _ = window_vibrancy::clear_vibrancy(&webview);
        }
    }
    #[cfg(not(any(target_os = "windows", target_os = "macos")))]
    {
        let _ = (&webview, enabled);
    }
    Ok(())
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
            pick_local_file,
            mongo_test_connection,
            mongo_save_snapshot,
            save_local_plugin,
            remove_local_plugin,
            set_glass_effect
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
