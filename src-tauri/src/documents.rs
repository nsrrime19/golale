#[cfg(target_os = "windows")]
use tauri::Manager;

#[tauri::command]
pub fn documents_root(app: tauri::AppHandle) -> Result<Option<String>, String> {
    #[cfg(target_os = "windows")]
    {
        let file = app.path().app_config_dir().map_err(|e| e.to_string())?.join("documents-root.txt");
        if !file.exists() { return Ok(None); }
        return std::fs::read_to_string(file).map(Some).map_err(|e|e.to_string());
    }
    #[cfg(not(target_os = "windows"))]
    { let _ = app; Ok(None) }
}

#[tauri::command]
pub fn set_documents_root(app: tauri::AppHandle, path: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let root = std::fs::canonicalize(path).map_err(|e| e.to_string())?;
        if !root.is_dir() { return Err("پوشه معتبر نیست".into()); }
        let config = app.path().app_config_dir().map_err(|e| e.to_string())?;
        std::fs::create_dir_all(&config).map_err(|e|e.to_string())?;
        std::fs::write(config.join("documents-root.txt"),root.to_string_lossy().as_bytes()).map_err(|e|e.to_string())?;
        Ok(())
    }
    #[cfg(not(target_os = "windows"))]
    { let _ = (app,path); Err("این قابلیت مخصوص ویندوز است".into()) }
}

#[tauri::command]
pub fn student_documents(app: tauri::AppHandle, id: String, name: String, open: bool) -> Result<String, String> {
    // A stable ID is the folder suffix; never accept a caller-supplied relative path.
    if id.is_empty() || id.len()>80 || !id.chars().all(|c|c.is_ascii_alphanumeric() || c=='-') { return Err("شناسه نامعتبر است".into()); }
    #[cfg(target_os = "windows")]
    {
        let root = documents_root(app)?.ok_or("ابتدا مسیر مدارک را در تنظیمات انتخاب کنید")?;
        let root = std::fs::canonicalize(root).map_err(|e|e.to_string())?;
        if !root.is_dir() { return Err("پوشه اصلی در دسترس نیست".into()); }
        let suffix = format!("-{}", id);
        let existing = std::fs::read_dir(&root).map_err(|e|e.to_string())?.filter_map(Result::ok).find(|entry|entry.file_type().map(|t|t.is_dir() && !t.is_symlink()).unwrap_or(false) && entry.file_name().to_string_lossy().ends_with(&suffix));
        let safe_name: String = name.chars().filter(|c|c.is_alphanumeric() || *c==' ' || *c=='-').take(60).collect();
        let folder = existing.map(|e|e.path()).unwrap_or_else(||root.join(format!("{}{}",if safe_name.trim().is_empty(){"هنرجو"}else{safe_name.trim()},suffix)));
        std::fs::create_dir_all(&folder).map_err(|e|e.to_string())?;
        let folder = std::fs::canonicalize(folder).map_err(|e|e.to_string())?;
        if !folder.starts_with(&root) { return Err("مسیر خارج از پوشه مدارک است".into()); }
        if open {
            let raw = folder.to_string_lossy();
            let friendly = if let Some(unc) = raw.strip_prefix(r"\\?\UNC\") { format!(r"\\{}", unc) } else { raw.strip_prefix(r"\\?\").unwrap_or(&raw).to_owned() };
            std::process::Command::new("explorer.exe").arg(friendly).spawn().map_err(|e|e.to_string())?;
        }
        Ok(folder.to_string_lossy().to_string())
    }
    #[cfg(not(target_os = "windows"))]
    { let _ = (app,id,name,open); Err("این قابلیت مخصوص ویندوز است".into()) }
}
