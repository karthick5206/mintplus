package com.mintplus.view.splash;

import android.Manifest;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Handler;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.Navigation;

import com.mintplus.R;
import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.viewmodel.ConnexionViewModel;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.AppConstants;
import com.mintplus.di.utility.Utils;
import com.tbruyelle.rxpermissions2.RxPermissions;

import dagger.hilt.android.AndroidEntryPoint;

@AndroidEntryPoint
public class splashFragment extends Fragment {

    private ConnexionViewModel mConnexionViewModel;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        mConnexionViewModel = new ViewModelProvider(this).get(ConnexionViewModel.class);
        return inflater.inflate(R.layout.fragment_splash, container, false);
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        Variableinit();
    }

    private void Variableinit() {
        CommonRequest aRequest = new CommonRequest();
        aRequest.DeviceType = "Android";
        mConnexionViewModel.AppVersion(aRequest);
        ListenForData();
    }

    private void LogintoAPP() {
        new Handler().postDelayed(() -> {
            if (PreferenceManager.getPrefInstance(getActivity()).IsLoggedUser())
                try {
                    Navigation.findNavController(getView()).navigate(R.id.action_splashFragment_to_HomeFragment);
                } catch (Exception e) {
                    e.printStackTrace();
                }
            else {
                new RxPermissions(getActivity())
                        .request(Manifest.permission.ACCESS_FINE_LOCATION)
                        .subscribe(granted -> {
                            if (granted) {
                                Navigation.findNavController(getView()).navigate(R.id.action_splashFragment_to_SigninFragment);
                                // Navigation.findNavController(getView()).navigate(R.id.action_splashFragment_to_appupdateFragment);
                            }
                        });
            }
        }, 3000);
    }

    private void ListenForData() {
        mConnexionViewModel.AppVersionLiveData.observe(getViewLifecycleOwner(), appversionresponse -> {
            if (Utils.isSuccess(appversionresponse.ServerMsg)) {
                AppConstants.mGoogleAPIKEY=appversionresponse.GmapKey;
                if (appversionresponse.ForceUpdate.equalsIgnoreCase("0")) {
                    LogintoAPP();
                } else if (appversionresponse.ForceLogout.equalsIgnoreCase("0")) {
                    LogintoAPP();
                } else if (appversionresponse.ForceUpdate.equalsIgnoreCase("1")) {
                    if (Utils.GetAppVersion(getContext()).equalsIgnoreCase(appversionresponse.Version)) {
                        LogintoAPP();
                    } else {
                        Navigation.findNavController(getView()).navigate(R.id.action_splashFragment_to_appupdateFragment);
                    }
                } else if (appversionresponse.ForceLogout.equalsIgnoreCase("1")) {
                    if (Utils.GetAppVersion(getContext()).equalsIgnoreCase(appversionresponse.Version)) {
                        LogintoAPP();
                    } else {
                        AppConstants.mFavouritesID.clear();
                        PreferenceManager.getPrefInstance(getActivity()).saveLoggedUser(false);
                        PreferenceManager.getPrefInstance(getActivity()).saveCustomerData(null);
                        PreferenceManager.getPrefInstance(getActivity()).saveCustomeraddress(null);
                        Navigation.findNavController(getView()).navigate(R.id.action_splashFragment_to_SigninFragment);
                    }
                }
            }
        });
    }
}