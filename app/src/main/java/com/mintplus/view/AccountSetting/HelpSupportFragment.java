package com.mintplus.view.AccountSetting;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.navigation.Navigation;

import com.mintplus.R;

import butterknife.ButterKnife;
import butterknife.OnClick;

public class HelpSupportFragment extends Fragment implements View.OnClickListener {


    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.fragment_helsupport, container, false);
        ButterKnife.bind(this, aView);
        return aView;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        Variableinit();
    }

    private void Variableinit() {


    }

    @OnClick({R.id.aboutus, R.id.Contactus, R.id.termscond, R.id.privacypolicy})
    public void onClick(View v) {
        Bundle aBundle = new Bundle();
        switch (v.getId()) {
            case R.id.aboutus:
                aBundle.putString("content", "About Us");
                break;
            case R.id.Contactus:
                aBundle.putString("content", "Contact us");
                break;
            case R.id.termscond:
                aBundle.putString("content", "TERMS & CONDITIONS");
                break;
            case R.id.privacypolicy:
                aBundle.putString("content", "Privacy Policy");
                break;
        }
        Navigation.findNavController(getView()).navigate(R.id.action_HelpSupportFragment_to_HelpContentFragment, aBundle);
    }
}
