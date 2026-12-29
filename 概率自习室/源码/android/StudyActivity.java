package app.offline.probability26;

import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.drawable.Drawable;
import android.view.Gravity;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.util.AtomicFile;
import java.io.File;
import java.io.FileOutputStream;
import android.widget.TextView;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/** Self-contained reader. No external pages, file URLs or storage permissions. */
public final class StudyActivity extends Activity {
    private static final String PAGE="https://appassets.androidplatform.net/index.html";
    private static final int CREATE=35, OPEN=36, MAX=8*1024*1024;
    private WebView web;
    private FrameLayout shell;
    private TextView opening;
    private FrameLayout launchCover;
    private AtomicFile localState;
    private String previousState;
    private String backupData;
    private final ExecutorService files=Executors.newSingleThreadExecutor();

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        shell=new FrameLayout(this);
        setContentView(shell);
        if (Build.VERSION.SDK_INT>=30) installInsets();
        setColors(isNight());
        localState=new AtomicFile(new File(getFilesDir(),"study-v1.json"));
        try { web=new WebView(this); }
        catch (RuntimeException failure) {
            TextView fallback=new TextView(this);
            fallback.setText("系统 WebView 无法启动，请先启用或更新 Android 系统 WebView。");
            fallback.setTextSize(18);
            fallback.setGravity(Gravity.CENTER);
            fallback.setTextColor(isNight()?Color.WHITE:Color.rgb(30,35,64));
            fallback.setPadding(48,160,48,48);
            shell.addView(fallback);
            return;
        }
        shell.addView(web,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        web.setBackgroundColor(isNight()?Color.rgb(19,22,41):Color.rgb(246,247,252));
        // Early Android WebViews can leave rectangular compositor tiles unpainted.
        android.content.pm.PackageInfo engine=WebView.getCurrentWebViewPackage();
        if(engine!=null&&engine.versionName!=null&&engine.versionName.matches("[1-7][0-9]\\..*"))
            web.setLayerType(View.LAYER_TYPE_SOFTWARE,null);
        showOpening();
        WebSettings cfg=web.getSettings();
        cfg.setJavaScriptEnabled(true);
        cfg.setDomStorageEnabled(true);
        cfg.setAllowFileAccess(false);
        cfg.setAllowContentAccess(false);
        cfg.setAllowFileAccessFromFileURLs(false);
        cfg.setAllowUniversalAccessFromFileURLs(false);
        cfg.setJavaScriptCanOpenWindowsAutomatically(false);
        cfg.setSupportMultipleWindows(false);
        cfg.setGeolocationEnabled(false);
        cfg.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        cfg.setCacheMode(WebSettings.LOAD_NO_CACHE);
        cfg.setBlockNetworkLoads(true);
        cfg.setTextZoom(100);
        cfg.setSupportZoom(true);
        cfg.setBuiltInZoomControls(true);
        cfg.setDisplayZoomControls(false);
        if (Build.VERSION.SDK_INT>=29&&Build.VERSION.SDK_INT<=32) cfg.setForceDark(WebSettings.FORCE_DARK_OFF);
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req) {
                if(req.isForMainFrame()&&"GET".equals(req.getMethod())&&PAGE.equals(req.getUrl().toString())){
                    try {return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));}
                    catch(IOException ignored) { }
                }
                return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",null,new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) { return true; }
            @Override public void onPageFinished(WebView v,String url){
                if(PAGE.equals(url))v.evaluateJavascript("if(window.psRefreshTheme)window.psRefreshTheme()",null);
            }
        });
        web.addJavascriptInterface(new FilesBridge(),"StudyAndroid");
        if (Build.VERSION.SDK_INT>=33) installBack();
        web.loadUrl(PAGE);
    }

    private void showOpening(){
        final float density=getResources().getDisplayMetrics().density;
        opening=new TextView(this);
        opening.setText("概率自习室");
        opening.setTextSize(21);
        opening.setTypeface(null,android.graphics.Typeface.BOLD);
        opening.setGravity(Gravity.CENTER);
        opening.setTextColor(isNight()?Color.WHITE:Color.rgb(30,35,64));
        launchCover=new FrameLayout(this);
        launchCover.setBackgroundColor(isNight()?Color.rgb(19,22,41):Color.rgb(246,247,252));
        int margin=(int)(30*density);
        opening.setPadding(margin,0,margin,margin);
        Drawable icon=getApplicationInfo().loadIcon(getPackageManager());
        int side=(int)(72*density);
        icon.setBounds(0,0,side,side);
        opening.setCompoundDrawables(null,icon,null,null);
        opening.setCompoundDrawablePadding((int)(16*density));
        opening.setClickable(true);
        launchCover.setClickable(true);
        launchCover.addView(opening,new FrameLayout.LayoutParams(-1,-2,Gravity.CENTER));
        shell.addView(launchCover,new FrameLayout.LayoutParams(-1,-1));
        shell.postDelayed(()->{
            if(opening!=null&&!isFinishing()&&web!=null){
                opening.setTypeface(null,android.graphics.Typeface.NORMAL);
                opening.setTextSize(16);
                opening.setText("题库仍在加载。若长时间没有响应，请更新系统 WebView 后重试。点击此处可重新载入。");
                opening.setOnClickListener(v->web.reload());
            }
        },13000);
    }
    private void hideOpening(){
        if(opening==null)return;
        shell.removeView(launchCover);
        launchCover=null;
        opening=null;
    }
    private boolean isNight(){
        return (getResources().getConfiguration().uiMode&Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
    }
    private void installInsets(){
        getWindow().setDecorFitsSystemWindows(false);
        shell.setOnApplyWindowInsetsListener((v,insets)->{
            Insets p=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
            v.setPadding(p.left,p.top,p.right,p.bottom);
            return WindowInsets.CONSUMED;
        });
        shell.requestApplyInsets();
    }
    private void setColors(boolean dark){
        int c=dark?Color.rgb(19,22,41):Color.rgb(246,247,252);
        shell.setBackgroundColor(c);
        if(web!=null)web.setBackgroundColor(c);
        Window win=getWindow();
        if(Build.VERSION.SDK_INT>=30){
            win.setStatusBarColor(Color.TRANSPARENT);
            win.setNavigationBarColor(Color.TRANSPARENT);
            win.setNavigationBarContrastEnforced(false);
            if(Build.VERSION.SDK_INT==30){
                View decor=win.getDecorView();
                int light=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                decor.setSystemUiVisibility((decor.getSystemUiVisibility()&~light)|(dark?0:light));
            }
            WindowInsetsController controller=win.getInsetsController();
            int both=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if(controller!=null)controller.setSystemBarsAppearance(dark?0:both,both);
        } else {
            win.setStatusBarColor(c);win.setNavigationBarColor(c);
            win.getDecorView().setSystemUiVisibility(dark?0:(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR));
        }
    }
    private void installBack(){
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::goBack);
    }
    private void goBack(){
        if(web==null){finish();return;}
        web.evaluateJavascript("window.psBack ? window.psBack() : false",result->{
            if(!"true".equals(result))finish();
        });
    }
    @Override public void onBackPressed(){goBack();}
    @Override public void onConfigurationChanged(Configuration state){
        super.onConfigurationChanged(state);
        js("if(window.psRefreshTheme)window.psRefreshTheme()");
    }
    @Override protected void onPause(){
        if(web!=null){web.evaluateJavascript("if(window.psSave)window.psSave()",null);web.onPause();}
        super.onPause();
    }
    @Override protected void onResume(){
        super.onResume();
        if(web!=null){web.onResume();js("if(window.psWake)window.psWake()");}
    }
    @Override protected void onDestroy(){
        files.shutdown();
        hideOpening();
        if(web!=null){shell.removeView(web);web.removeJavascriptInterface("StudyAndroid");web.destroy();web=null;}
        super.onDestroy();
    }
    private void js(String expression){
        runOnUiThread(()->{if(web!=null&&!isFinishing())web.evaluateJavascript(expression,null);});
    }
    private void message(String msg){js("if(window.psMessage)window.psMessage("+JSONObject.quote(msg)+")");}

    public final class FilesBridge {
        // A JavascriptInterface method runs on WebView's bridge thread. A successful
        // return means the record reached the app-private file before JS confirms it.
        @JavascriptInterface public synchronized String loadState(){
            try{
                byte[] bytes=localState.readFully();
                if(bytes.length==0||bytes.length>MAX)return "!";
                previousState=new String(bytes,StandardCharsets.UTF_8);
                return previousState;
            }catch(java.io.FileNotFoundException absent){
                return localState.getBaseFile().exists()?"!":"";
            }catch(IOException error){return "!";}
        }
        @JavascriptInterface public synchronized boolean saveState(String json){
            if(json==null||json.length()>MAX)return false;
            if(json.equals(previousState))return true;
            byte[] bytes=json.getBytes(StandardCharsets.UTF_8);
            if(bytes.length>MAX)return false;
            FileOutputStream out=null;
            try{
                out=localState.startWrite();
                out.write(bytes);
                out.getFD().sync();
                localState.finishWrite(out);
                previousState=json;
                return true;
            }catch(IOException e){
                if(out!=null)localState.failWrite(out);
                return false;
            }
        }
        @JavascriptInterface public void ready(){
            runOnUiThread(()->{
                if(web==null||opening==null||isFinishing())return;
                web.postVisualStateCallback(1,new WebView.VisualStateCallback(){
                    @Override public void onComplete(long id){hideOpening();}
                });
                shell.postDelayed(StudyActivity.this::hideOpening,1500);
            });
        }
        @JavascriptInterface public boolean darkSystem(){return isNight();}
        @JavascriptInterface public void tint(boolean dark){runOnUiThread(()->{if(!isFinishing())setColors(dark);});}
        @JavascriptInterface public void backup(String raw){
            if(raw==null||raw.getBytes(StandardCharsets.UTF_8).length>MAX){message("备份文件过大，暂时无法导出");return;}
            runOnUiThread(()->{
                if(isFinishing())return;
                backupData=raw;
                Intent write=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                String day=new SimpleDateFormat("yyyy-MM-dd",Locale.US).format(new Date());
                write.setType("application/json").putExtra(Intent.EXTRA_TITLE,"概率自习室-"+day+".json");
                try {startActivityForResult(write,CREATE);}
                catch(RuntimeException e){backupData=null;message("系统没有可用的文件选择器");}
            });
        }
        @JavascriptInterface public void restore(){
            runOnUiThread(()->{
                if(isFinishing())return;
                Intent read=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try {startActivityForResult(read,OPEN);}
                catch(RuntimeException e){message("系统没有可用的文件选择器");}
            });
        }
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        final String src=backupData;backupData=null;
        if(result!=RESULT_OK||data==null||data.getData()==null)return;
        final Uri uri=data.getData();
        if(!"content".equals(uri.getScheme())){message("请选择系统文件管理器中的文档");return;}
        if(code==CREATE&&src!=null)files.execute(()->{
            try(OutputStream output=getContentResolver().openOutputStream(uri,"wt")){
                if(output==null)throw new IOException();
                output.write(src.getBytes(StandardCharsets.UTF_8));
                output.flush();
            }catch(Exception e){message("保存失败，请换一个位置后重试");return;}
            message("学习记录已导出");
        });
        if(code==OPEN)files.execute(()->{
            try(InputStream in=getContentResolver().openInputStream(uri)){
                if(in==null)throw new IOException();
                ByteArrayOutputStream content=new ByteArrayOutputStream();
                byte[] buf=new byte[16384];int n;
                while((n=in.read(buf))!=-1){
                    if(content.size()+n>MAX){message("请选择 8 MB 以内的 JSON 备份");return;}
                    content.write(buf,0,n);
                }
                String quoted=JSONObject.quote(new String(content.toByteArray(),StandardCharsets.UTF_8))
                    .replace("\u2028","\\u2028").replace("\u2029","\\u2029");
                js("if(window.psImport)window.psImport("+quoted+")");
            }catch(Exception e){message("无法打开备份，请检查文件后重试");}
        });
    }
}
