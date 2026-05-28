import os, glob, re

target_dir = 'd:/Career_Assistance/frontend/app'
files_to_check = []
for root, dirs, files in os.walk(target_dir):
    for file in files:
        if file == 'page.js':
            files_to_check.append(os.path.join(root, file))

for filepath in files_to_check:
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    modified = False
    
    # Remove Feedback link
    if 'Feedback</span>' in content:
        content = re.sub(
            r'<li>\s*<Link href=\"#\"[^>]*>\s*<span class=\"material-symbols-outlined\">analytics</span>\s*<span class=\"font-label-sm text-label-sm\">Feedback</span>\s*</Link>\s*</li>',
            '', content, flags=re.MULTILINE
        )
        content = re.sub(
            r'<li>\s*<Link href=\"#\"[^>]*>\s*<span className=\"material-symbols-outlined\">analytics</span>\s*<span className=\"font-label-sm text-label-sm\">Feedback</span>\s*</Link>\s*</li>',
            '', content, flags=re.MULTILINE
        )
        modified = True

    # Modify Upgrade to Pro
    upgrade_pattern = r'<button className=\"bg-primary text-on-primary font-label-sm text-label-sm rounded-xl py-3 px-4 mb-2 hover:opacity-90 transition-opacity flex justify-center items-center gap-2\">\s*<span className=\"material-symbols-outlined text-\[20px\]\">workspace_premium</span>\s*Upgrade to Pro\s*</button>'
    replacement_upgrade = '''<button className="bg-primary text-on-primary font-label-sm text-label-sm rounded-xl py-3 px-4 mb-2 hover:opacity-90 transition-opacity flex flex-col items-center justify-center gap-1">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">workspace_premium</span>
              Upgrade to Pro
            </div>
            <span className="text-[10px] bg-on-primary/20 px-2 py-0.5 rounded-full font-medium tracking-wider uppercase">Coming Soon</span>
          </button>'''
    
    if re.search(upgrade_pattern, content):
        content = re.sub(upgrade_pattern, replacement_upgrade, content)
        modified = True
        
    # Modify Logout button
    logout_pattern = r'<button className=\"text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors\">\s*<span className=\"material-symbols-outlined text-\[20px\]\">logout</span>\s*Logout\s*</button>'
    replacement_logout = '''<button className="text-error font-label-sm text-label-sm hover:bg-error/10 rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors">
              <span className="material-symbols-outlined text-[20px]">logout</span>
              Logout
            </button>'''
            
    if re.search(logout_pattern, content):
        content = re.sub(logout_pattern, replacement_logout, content)
        modified = True
        
    if modified:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        print(f'Modified {filepath}')
