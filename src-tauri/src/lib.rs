mod documents;
mod notifications;
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let migrations = vec![tauri_plugin_sql::Migration {
        version: 1,
        description: "create_app_state",
        sql: include_str!("../migrations/001_app_state.sql"),
        kind: tauri_plugin_sql::MigrationKind::Up,
    }];

    let builder = tauri::Builder::default().invoke_handler(tauri::generate_handler![documents::documents_root, documents::set_documents_root, documents::student_documents, notifications::show_windows_notification]);
    #[cfg(target_os = "android")]
    let builder = builder.plugin(tauri_plugin_biometric::init());

    builder
        .plugin(tauri_plugin_sql::Builder::default()
            .add_migrations("sqlite:golale.db", migrations)
            .build())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .run(tauri::generate_context!())
        .expect("Failed to run Golale");
}
