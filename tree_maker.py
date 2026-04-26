import os

# --- НАСТРОЙКИ (можешь менять под себя) ---
# Папки, которые нужно ИГНОРИРОВАТЬ (не показывать)
IGNORE_DIRS = {'.git', '__pycache__', 'node_modules', 'bin', 'obj', 'build', 'dist', 'myenv', '.idea', '.vscode', '.vs'}
# Файлы, которые нужно игнорировать (по расширению)
IGNORE_EXTENSIONS = {'.pyc', '.log', '.tmp', '.bak'}
# Имя файла для сохранения
OUTPUT_FILE = 'project_structure.txt'
# -----------------------------------------

def write_tree(start_path, output_file):
    with open(output_file, 'w', encoding='utf-8') as f:
        # Пишем корневую папку
        f.write(os.path.basename(start_path) + '/\n')
        
        # os.walk проходит по всем папкам и файлам [citation:4][citation:8]
        for root, dirs, files in os.walk(start_path):
            # Уровень вложенности
            level = root.replace(start_path, '').count(os.sep)
            indent = '│   ' * level
            
            # Исключаем ненужные папки прямо во время обхода [citation:8]
            dirs[:] = [d for d in dirs if d not in IGNORE_DIRS]
            
            # Записываем имя текущей папки
            if level > 0:
                f.write(f"{indent}├── {os.path.basename(root)}/\n")
            
            # Записываем файлы в этой папке
            sub_indent = '│   ' * (level + 1)
            for file in sorted(files):
                # Проверяем, не нужно ли игнорировать файл по расширению
                if not any(file.endswith(ext) for ext in IGNORE_EXTENSIONS):
                    f.write(f"{sub_indent}├── {file}\n")

if __name__ == "__main__":
    write_tree('.', OUTPUT_FILE)
    print(f"✅ Структура проекта сохранена в {OUTPUT_FILE}")