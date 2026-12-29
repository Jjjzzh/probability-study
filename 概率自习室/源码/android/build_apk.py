"""Build the offline APK with JDK 21 and Android build-tools 36.0.0. No network access is used."""
import ctypes, json, os, secrets, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path
from ctypes import wintypes
here=Path(__file__).resolve().parent
app=here.parents[1]
project=app.parent
sdk=Path(os.environ.get('ANDROID_HOME') or os.environ.get('ANDROID_SDK_ROOT') or project/'tmp/prob-work/sdk').resolve()
b=sdk/'build-tools'/'36.0.0'
android=sdk/'platforms'/'android-36'/'android.jar'
javac_exe=shutil.which('javac')
if os.environ.get('JAVA_HOME'):
 jdk=Path(os.environ['JAVA_HOME'])/'bin'
elif javac_exe:
 jdk=Path(javac_exe).resolve().parent
else:
 raise FileNotFoundError('Set JAVA_HOME to a JDK 21 installation.')
java=jdk/'java.exe'
javac=jdk/'javac.exe'
html=app/'概率自习室.html'
target=app/'概率自习室.apk'
signhome=Path(os.environ['LOCALAPPDATA'])/'概率自习室'/'签名'
keystore=signhome/'study-release.p12'
passfile=signhome/'signing.dpapi'
sys.stdout.reconfigure(encoding='utf8')
for f in [html,android,b/'aapt2.exe',b/'lib/d8.jar',b/'lib/apksigner.jar',java,javac,jdk/'keytool.exe']:
 if not f.is_file():raise FileNotFoundError(f)
def run(*args,secrets_env=False,show=True):
 env=os.environ.copy()
 if secrets_env:env['PROB26_SIGNING']=password
 p=subprocess.run([str(a) for a in args],env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 try:s=p.stdout.decode('utf8')
 except UnicodeDecodeError:s=p.stdout.decode('gb18030',errors='replace')
 if (show or p.returncode) and s.strip():print(s.strip(),flush=True)
 if p.returncode:raise RuntimeError(str(args[0])+' returned '+str(p.returncode))
 return s
class Blob(ctypes.Structure):
 _fields_=[('cbData',wintypes.DWORD),('pbData',ctypes.c_void_p)]
def dpapi(data,protect):
 obj=ctypes.create_string_buffer(data)
 original=Blob(len(data),ctypes.cast(obj,ctypes.c_void_p))
 result=Blob()
 lib=ctypes.WinDLL('crypt32',use_last_error=True)
 method=lib.CryptProtectData if protect else lib.CryptUnprotectData
 if not method(ctypes.byref(original),None,None,None,None,1,ctypes.byref(result)):
  raise ctypes.WinError(ctypes.get_last_error())
 try:return ctypes.string_at(result.pbData,result.cbData)
 finally:ctypes.windll.kernel32.LocalFree(ctypes.c_void_p(result.pbData))
def signing_password():
 if passfile.exists():return dpapi(passfile.read_bytes(),False).decode('ascii')
 if keystore.exists():raise RuntimeError('Signing password is unavailable. Original key preserved.')
 signhome.mkdir(parents=True,exist_ok=True)
 pw=secrets.token_urlsafe(32)
 with passfile.open('xb') as f:f.write(dpapi(pw.encode('ascii'),True))
 return pw
def build():
 global password
 print('Link resources',flush=True)
 shutil.copyfile(here/'AndroidManifest.xml','AndroidManifest.xml')
 shutil.copytree(here/'res','res')
 Path('assets').mkdir();shutil.copyfile(html,'assets/index.html')
 run(b/'aapt2.exe','compile','--dir','res','-o','compiled.zip')
 run(b/'aapt2.exe','link','--manifest','AndroidManifest.xml','-I',android,'-A','assets','--min-sdk-version','26','--target-sdk-version','36','-o','base.apk','compiled.zip')
 print('Compile activity',flush=True)
 Path('classes').mkdir();Path('dex').mkdir()
 shutil.copyfile(here/'StudyActivity.java','StudyActivity.java')
 run(javac,'--release','8','-encoding','UTF-8','-g:none','-classpath',android,'-d','classes','StudyActivity.java')
 with zipfile.ZipFile('java.zip','w') as z:
  for p in Path('classes').rglob('*.class'):z.write(p,p.relative_to('classes').as_posix())
 run(java,'-cp',b/'lib/d8.jar','com.android.tools.r8.D8','--min-api','26','--release','--lib',android,'--output','dex','java.zip')
 with zipfile.ZipFile('base.apk','a') as z:
  for p in Path('dex').glob('*.dex'):z.write(p,p.name,compress_type=zipfile.ZIP_STORED)
 run(b/'zipalign.exe','-f','-p','4','base.apk','aligned.apk')
 print('Sign and verify',flush=True)
 password=signing_password()
 if not keystore.exists():
  run(jdk/'keytool.exe','-genkeypair','-noprompt','-alias','probability26','-keyalg','RSA','-keysize','3072','-validity','12000','-dname','CN=Probability Study 2026, O=Offline Study','-keystore',keystore,'-storetype','PKCS12','-storepass:env','PROB26_SIGNING','-keypass:env','PROB26_SIGNING',secrets_env=True)
 sign=[java,'-jar',b/'lib/apksigner.jar']
 run(*sign,'sign','--ks',keystore,'--ks-key-alias','probability26','--ks-pass','env:PROB26_SIGNING','--key-pass','env:PROB26_SIGNING','--v1-signing-enabled','true','--v2-signing-enabled','true','--v3-signing-enabled','true','--v4-signing-enabled','false','--out','signed.apk','aligned.apk',secrets_env=True)
 password=None
 run(*sign,'verify','--verbose','--print-certs','signed.apk')
 run(b/'zipalign.exe','-c','-p','4','signed.apk')
 metadata=run(b/'aapt2.exe','dump','badging','signed.apk',show=False)
 print('\n'.join(x for x in metadata.splitlines() if x.startswith(('package:','sdkVersion:','targetSdkVersion:','application-label:','uses-permission:','launchable-activity:'))))
 if 'uses-permission:' in metadata:raise ValueError('Unexpected permission')
 assert 'app.offline.probability26.StudyActivity' in metadata
 with zipfile.ZipFile('signed.apk') as z:
  assert z.testzip()==None and z.read('assets/index.html')==html.read_bytes() and z.read('classes.dex')[:4]==b'dex\n'
 shutil.copyfile('signed.apk',target)
 print('APK verified:',target,target.stat().st_size,flush=True)
work=project/'tmp/prob-work/apk-build'
work.mkdir(parents=True,exist_ok=True)
# Use an isolated build directory per invocation. Keep the compiled files for local diagnostics.
start=os.getcwd()
os.chdir(tempfile.mkdtemp(prefix='ps26-',dir=work))
try:build()
finally:os.chdir(start)
