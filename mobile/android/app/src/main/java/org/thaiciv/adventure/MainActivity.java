package org.thaiciv.adventure;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AdventureSharePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
