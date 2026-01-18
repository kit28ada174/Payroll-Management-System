import os

def check_files(directory):
    for root, dirs, files in os.walk(directory):
        for file in files:
            if file.endswith(('.js', '.jsx', '.css')):
                path = os.path.join(root, file)
                try:
                    with open(path, 'r', encoding='utf-8') as f:
                        content = f.read()
                        for i, char in enumerate(content):
                            if ord(char) > 127:
                                print(f"Non-ASCII character {char} (ord {ord(char)}) found in {path} at index {i}")
                except Exception as e:
                    print(f"Error reading {path}: {e}")

check_files('d:/Users/DELL/Downloads/fsd/payroll-system/frontend/src')
