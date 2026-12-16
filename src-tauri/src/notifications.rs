// Wait for Windows' notification API, rather than discarding its error in a detached task.
#[tauri::command]
pub async fn show_windows_notification(app: tauri::AppHandle, title: String, body: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        if title.len() > 200 || body.len() > 2000 { return Err("متن اعلان بیش از حد بلند است".into()); }
        let identifier = app.config().identifier.clone();
        tauri::async_runtime::spawn_blocking(move || {
            notify_rust::Notification::new().summary(&title).body(&body).app_id(&identifier)
                .show().map(|_| ()).map_err(|e| e.to_string())
        }).await.map_err(|e|e.to_string())?
    }
    #[cfg(not(target_os = "windows"))]
    { let _ = (app,title,body); Err("این مسیر اعلان مخصوص ویندوز است".into()) }
}
