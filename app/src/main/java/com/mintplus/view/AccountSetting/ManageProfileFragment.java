package com.mintplus.view.AccountSetting;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatEditText;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.fragment.app.Fragment;

import com.google.android.material.textfield.TextInputLayout;
import com.mintplus.R;
import com.mintplus.di.modules.PreferenceManager;

import java.util.List;

import butterknife.BindView;
import butterknife.BindViews;
import butterknife.ButterKnife;
import dagger.hilt.android.AndroidEntryPoint;

@AndroidEntryPoint
public class ManageProfileFragment extends Fragment {


   @BindViews({R.id.NameEdt,R.id.MobileEdt,R.id.EmailEdt})
   List<TextInputLayout> mViewEdt;

   @Nullable
   @Override
   public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
      View aView = inflater.inflate(R.layout.fragment_profile, container, false);
      ButterKnife.bind(this, aView);
      return aView;
   }

   @Override
   public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
      super.onViewCreated(view, savedInstanceState);
      Variableinit();
   }

   private void Variableinit() {
      mViewEdt.get(0).getEditText().setText(PreferenceManager.getPrefInstance(getActivity()).getCustomerData().Name);
      mViewEdt.get(1).getEditText().setText(PreferenceManager.getPrefInstance(getActivity()).getCustomerData().Mobile);
      mViewEdt.get(2).getEditText().setText(PreferenceManager.getPrefInstance(getActivity()).getCustomerData().Email);
   }
}
